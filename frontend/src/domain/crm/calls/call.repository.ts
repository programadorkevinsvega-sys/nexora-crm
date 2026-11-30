import type { PaginatedResult } from "../common/results/paginated-result"
import type { Pagination } from "../common/value-objects/Pagination"
import type { Call, CallCreateInput } from "./call.entity"

export interface CallFilters {
  contactId?: string
  authorUserId?: string
  tenantId?: string
  search?: string
  cursor?: string
  limit?: number
}

export interface CallRepository {
  list(filters?: CallFilters, pagination?: Pagination): Promise<PaginatedResult<Call>>
  getById(id: string): Promise<Call>
  create(data: CallCreateInput): Promise<Call>
}
