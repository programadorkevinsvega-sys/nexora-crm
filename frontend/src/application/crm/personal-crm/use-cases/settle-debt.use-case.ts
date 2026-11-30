import type { Result } from "@/src/domain/crm/common/results/result"
import { success, failure } from "@/src/domain/crm/common/results/result"
import type { DebtRepository } from "@/src/domain/crm/personal-crm/debt.repository"

export class SettleDebtUseCase {
  constructor(private repository: DebtRepository) {}

  async execute(id: string): Promise<Result<void>> {
    try {
      await this.repository.settle(id)
      return success(undefined)
    } catch (error) {
      return failure(error instanceof Error ? error : new Error(String(error)))
    }
  }
}
