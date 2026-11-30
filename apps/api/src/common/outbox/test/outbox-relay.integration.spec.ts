import { OutboxService, type OutboxDatabase } from '../outbox.service'
import { OutboxPublisherService, type OutboxNatsPublisher, type OutboxPublisherDatabase } from '../outbox-publisher.service'
import { DomainEvent } from '@crm/shared'
import { outboxEvents } from '@crm/database'
import type { SQL } from 'drizzle-orm'

class SampleCreatedEvent extends DomainEvent {
  aggregateType = 'Sample'
  eventName = 'sample.created'

  constructor(readonly aggregateId: string, readonly name: string) {
    super()
  }

  toPrimitives(): Record<string, unknown> {
    return { aggregateId: this.aggregateId, name: this.name }
  }
}

class TestOutboxService extends OutboxService {
  constructor(private readonly database: OutboxDatabase) {
    super()
  }

  protected override getDatabase(): OutboxDatabase {
    return this.database
  }
}

class TestOutboxPublisherService extends OutboxPublisherService {
  constructor(nats: OutboxNatsPublisher, private readonly database: OutboxPublisherDatabase) {
    super(nats)
  }

  protected override getDatabase(): OutboxPublisherDatabase {
    return this.database
  }
}

describe('Outbox & NATS JetStream Relay Integration', () => {
  const pendingRows: Array<typeof outboxEvents.$inferSelect> = [{
    id: 'evt-1',
    tenantId: 'tenant-1',
    aggregateType: 'Sample',
    aggregateId: 'agg-123',
    eventType: 'sample.created',
    payload: { name: 'Integration Test Entity' },
    published: false,
    createdAt: new Date(),
  }]

  const values = jest.fn(async (_payload: typeof outboxEvents.$inferInsert) => undefined)
  const insert = jest.fn((_table: typeof outboxEvents) => ({ values }))
  const outboxDatabase: OutboxDatabase = { insert }

  const limit = jest.fn<Promise<Array<typeof outboxEvents.$inferSelect>>, [number]>().mockResolvedValue(pendingRows)
  const selectWhere = jest.fn((_condition: SQL) => ({ limit }))
  const from = jest.fn((_table: typeof outboxEvents) => ({ where: selectWhere }))
  const select = jest.fn(() => ({ from }))

  const updateWhere = jest.fn((_condition: SQL) => Promise.resolve(undefined))
  const set = jest.fn((_values: Partial<typeof outboxEvents.$inferInsert>) => ({ where: updateWhere }))
  const update = jest.fn((_table: typeof outboxEvents) => ({ set }))
  const publisherDatabase: OutboxPublisherDatabase = { select, update }

  const mockNats: jest.Mocked<OutboxNatsPublisher> = {
    publish: jest.fn().mockResolvedValue(undefined),
    publishScheduled: jest.fn().mockResolvedValue(undefined),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should write domain events to outbox table consistently', async () => {
    const service = new TestOutboxService(outboxDatabase)
    await service.publish(new SampleCreatedEvent('agg-123', 'Integration Entity'))

    expect(insert).toHaveBeenCalledWith(outboxEvents)
  })

  it('should poll unpublished outbox events and publish to NATS JetStream', async () => {
    const publisher = new TestOutboxPublisherService(mockNats, publisherDatabase)
    await publisher.publishPendingEvents()

    expect(mockNats.publish).toHaveBeenCalledWith(
      'crm.sample.created',
      expect.objectContaining({
        eventId: 'evt-1',
        eventType: 'sample.created',
        payload: { name: 'Integration Test Entity' },
      }),
    )
    expect(update).toHaveBeenCalledWith(outboxEvents)
    expect(updateWhere).toHaveBeenCalled()
  })
})
