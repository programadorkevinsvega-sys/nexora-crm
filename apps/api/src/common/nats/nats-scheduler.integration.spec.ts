import {
  connect,
  headers,
  StringCodec,
  AckPolicy,
  DeliverPolicy,
  ReplayPolicy,
  RetentionPolicy,
  StorageType,
  type JetStreamManager,
} from 'nats'

const hasNats = Boolean(process.env.NATS_URL)
type ScheduledStreamConfig = Parameters<JetStreamManager['streams']['add']>[0] & { allow_msg_schedules: boolean }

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

      try {
        const streamConfig: ScheduledStreamConfig = {
          name: stream,
          subjects: [scheduleSubject, targetSubject],
          storage: StorageType.File,
          retention: RetentionPolicy.Limits,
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
          ack_policy: AckPolicy.Explicit,
          deliver_policy: DeliverPolicy.All,
          replay_policy: ReplayPolicy.Instant,
        }
        await jsm.consumers.add(stream, consumerConfig)

        const consumer = await js.consumers.get(stream, durable)
        const batch = await consumer.fetch({ max_messages: 1, expires: 10_000 })
        let received: string | null = null

        for await (const message of batch) {
          received = codec.decode(message.data)
          message.ack()
        }

        expect(received).toBe(JSON.stringify(payload))
      } finally {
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
