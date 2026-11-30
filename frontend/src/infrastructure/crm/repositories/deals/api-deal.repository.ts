import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Deal as DomainDeal, type DealProps, type DealCreateInput, type DealUpdateInput } from "@/src/domain/crm/deals/deal.entity"

interface DealResponse {
  id: string
  tenantId: string
  pipelineId: string
  stageId: string
  contactId: string | null
  companyId: string | null
  name: string
  amount: number
  expectedCloseDate: string | null
  status: string
  assignedUserId: string | null
  createdAt: string
  updatedAt: string
}

export type Deal = DomainDeal
export type DealFilters = {
  pipelineId?: string
  stageId?: string
  status?: DealProps["status"]
  ownerUserId?: string
  cursor?: string
  limit?: number
}

function parseDealStatus(value: string): DealProps["status"] {
  switch (value) {
    case "OPEN":
    case "WON":
    case "LOST":
      return value
    default:
      throw new TypeError(`Unsupported deal status: ${value}`)
  }
}

function toDomainDeal(response: DealResponse): DomainDeal {
  const props: DealProps = {
    tenantId: response.tenantId,
    pipelineId: response.pipelineId,
    stageId: response.stageId,
    name: response.name,
    value: response.amount,
    currency: null,
    probability: null,
    status: parseDealStatus(response.status),
    contactId: response.contactId,
    companyId: response.companyId,
    ownerUserId: response.assignedUserId,
    closeDate: response.expectedCloseDate,
  }
  return new DomainDeal(response.id, response.createdAt, response.updatedAt, props)
}

export const ApiDealRepository = {
  async list(filters: DealFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainDeal>> {
    const { ownerUserId, ...rest } = filters
    const params = { ...rest, assignedUserId: ownerUserId, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<DealResponse>>(`/api/pipelines/deals${qs(params)}`)
    return { ...response, data: response.data.map(toDomainDeal) }
  },
  async getById(id: string): Promise<DomainDeal> {
    return toDomainDeal(await api.get<DealResponse>(`/api/pipelines/deals/${id}`))
  },
  async create(data: DealCreateInput): Promise<DomainDeal> {
    const response = await api.post<DealResponse>("/api/pipelines/deals", {
      pipelineId: data.pipelineId,
      stageId: data.stageId,
      name: data.name,
      amount: data.value,
      contactId: data.contactId,
      companyId: data.companyId,
      assignedUserId: data.ownerUserId,
      expectedCloseDate: data.closeDate,
    })
    return toDomainDeal(response)
  },
  async update(id: string, data: DealUpdateInput): Promise<DomainDeal> {
    const response = await api.put<DealResponse>(`/api/pipelines/deals/${id}`, {
      name: data.name,
      stageId: data.stageId,
      amount: data.value,
      contactId: data.contactId,
      companyId: data.companyId,
      assignedUserId: data.ownerUserId,
      expectedCloseDate: data.closeDate,
    })
    return toDomainDeal(response)
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/api/pipelines/deals/${id}`)
  },
  async move(id: string, stageId: string): Promise<DomainDeal> {
    await api.put<{ id: string }>(`/api/pipelines/deals/${id}/move`, { stageId })
    return this.getById(id)
  },
  async moveToStage(id: string, stageId: string): Promise<DomainDeal> {
    return this.move(id, stageId)
  },
  async win(id: string): Promise<DomainDeal> {
    await api.put<{ id: string }>(`/api/pipelines/deals/${id}/win`, {})
    return this.getById(id)
  },
  async lose(id: string, reason?: string): Promise<DomainDeal> {
    await api.put<{ id: string }>(`/api/pipelines/deals/${id}/lose`, reason ? { reasonId: reason } : {})
    return this.getById(id)
  },
}
