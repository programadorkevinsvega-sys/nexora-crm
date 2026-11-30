import { Injectable } from '@nestjs/common'
import { DomainEvent } from '@crm/shared'
import { getDb, outboxEvents } from '@crm/database'

export interface OutboxDatabase {
  insert(table: typeof outboxEvents): {
    values(values: typeof outboxEvents.$inferInsert): PromiseLike<unknown>
  }
}

@Injectable()
export class OutboxService {
  protected getDatabase(): OutboxDatabase {
    return getDb()
  }

  async publish(event: DomainEvent): Promise<void> {
    const db = this.getDatabase()
    const eventId = crypto.randomUUID()
    const occurredAt = new Date().toISOString()

    const enrichedPayload = {
      eventId,
      eventType: event.eventName,
      eventVersion: 1,
      occurredAt,
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      payload: event.toPrimitives(),
    }

    await db.insert(outboxEvents).values({
      id: eventId,
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      eventType: event.eventName,
      payload: enrichedPayload as Record<string, unknown>,
      published: false,
    })
  }

  async publishMany(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event)
    }
  }
}
