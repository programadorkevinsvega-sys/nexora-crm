import { OutboxService, type OutboxDatabase } from '../outbox.service'
import { DomainEvent } from '@crm/shared'
import { outboxEvents } from '@crm/database'

class SampleDomainEvent extends DomainEvent {
  readonly aggregateType = 'sample'
  readonly aggregateId = 'sample-123'
  readonly eventName = 'sample.created'

  toPrimitives(): Record<string, unknown> {
    return { name: 'Test Sample' }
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

describe('OutboxService', () => {
  it('should insert enriched domain event into outbox_events table', async () => {
    const values = jest.fn(async (_payload: typeof outboxEvents.$inferInsert) => undefined)
    const insert = jest.fn((_table: typeof outboxEvents) => ({ values }))
    const database: OutboxDatabase = { insert }
    const outbox = new TestOutboxService(database)

    await outbox.publish(new SampleDomainEvent())

    expect(insert).toHaveBeenCalledWith(outboxEvents)
    expect(values).toHaveBeenCalledWith(expect.objectContaining({
      aggregateType: 'sample',
      aggregateId: 'sample-123',
      eventType: 'sample.created',
      published: false,
    }))
  })
})
