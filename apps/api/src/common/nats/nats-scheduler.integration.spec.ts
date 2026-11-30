import { connect, consumerOpts, headers, StringCodec, type JetStreamClient, type JetStreamManager } from 'nats'

const hasNats = Boolean(process.env.NATS_URL)
type ScheduledStreamConfig = Parameters<JetStreamManager['streams']['add']>[0] & { allow_msg_schedules: boolean }
type PullSubscription = Awaited<ReturnType<JetStreamClient['pullSubscribe']>>

describe('NATS JetStream scheduled messages', () => {
  (hasNats ? it : it.skip)(
    'delivers an @at message to its target subject without a blocking timer',
    async () => {
      const natsUrl = process.env.NATS_URL
      if (!natsUrl) throw new Error('NATS_URL is required for this integration test')

      const connection = await connect({ servers: natsUrl })
      const js = connection.jetstream()
      const jsm = await connection.jetstreamManager()
      const codec = StringCodec()
      const suffix = Date.now().toString()
      const stream = `WF_SCHED_TEST_${suffix}`
      const scheduleSubject = `test.workflow.schedule.${suffix}`
      const targetSubject = `test.workflow.resume.${suffix}`
      const durable = `wf-sched-test-${suffix}`
      let subscription: PullSubscription | null = null

      try {
        const streamConfig: ScheduledStreamConfig = {
          name: stream,
          subjects: [scheduleSubject, targetSubject],
          storage: 'file',
          retention: 'limits',
          allow_msg_schedules: true,
        }
        await jsm.streams.add(streamConfig)

        const payload = { executionId: 'integration-test', scheduled: true }
        const messageHeaders = headers()
        messageHeaders.set('Nats-Schedule', `@at ${new Date(Date.now() + 1_500).toISOString()}`)
        messageHeaders.set('Nats-Schedule-Target', targetSubject)

        await js.publish(
          scheduleSubject,
          codec.encode(JSON.stringify(payload)),
          { msgID: `schedule-${suffix}`, headers: messageHeaders },
        )

        const consumerConfig: Parameters<JetStreamManager['consumers']['add']>[1] = {
          durable_name: durable,
          filter_subject: targetSubject,
          ack_policy: 'explicit',
          deliver_policy: 'all',
          replay_policy: 'instant',
        }
        await jsm.consumers.add(stream, consumerConfig)

        const consumerOptions = consumerOpts()
        consumerOptions.bind(stream, durable)
        consumerOptions.manualAck()
        subscription = await js.pullSubscribe('', consumerOptions)
        const batch = await subscription.fetch(1, { maxWait: 10_000 })
        let received: string | null = null

        for await (const message of batch) {
          received = codec.decode(message.data)
          message.ack()
        }

        expect(received).toBe(JSON.stringify(payload))
      } finally {
        subscription?.unsubscribe()
        try {
          await jsm.streams.delete(stream)
        } finally {
          await connection.close()
        }
      }
    },
    20_000,
  )
})
