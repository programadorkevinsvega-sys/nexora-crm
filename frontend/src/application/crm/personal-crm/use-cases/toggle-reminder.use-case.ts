import type { Result } from "@/src/domain/crm/common/results/result"
import { success, failure } from "@/src/domain/crm/common/results/result"
import type { ReminderRepository } from "@/src/domain/crm/personal-crm/reminder.repository"

export class ToggleReminderUseCase {
  constructor(private repository: ReminderRepository) {}

  async execute(id: string): Promise<Result<void>> {
    try {
      await this.repository.toggle(id)
      return success(undefined)
    } catch (error) {
      return failure(error instanceof Error ? error : new Error(String(error)))
    }
  }
}
