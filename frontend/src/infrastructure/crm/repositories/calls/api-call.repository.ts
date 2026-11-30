import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import type { CallFilters } from "@/src/domain/crm/calls/call.repository"
import { Call as DomainCall, type CallProps, type CallCreateInput } from "@/src/domain/crm/calls/call.entity"

interface CallResponse extends Omit<CallProps, "callType"> {
  id: string
  callType: string
  createdAt: string
}

function parseCallType(value: string): CallProps["callType"] {
  switch (value) {
    case "INBOUND":
    case "OUTBOUND":
    case "MEETING": return value
    default: throw new TypeError(`Unsupported call type: ${value}`)
  }
}

function toDomainCall(response: CallResponse): DomainCall {
  return DomainCall.create({
    tenantId: response.tenantId,
    contactId: response.contactId,
    callType: parseCallType(response.callType),
    durationSeconds: response.durationSeconds,
    summary: response.summary,
    happenedAt: response.happenedAt,
    authorUserId: response.authorUserId,
  }, response.id, response.createdAt, response.createdAt)
}

export const ApiCallRepository = {
  async list(filters: CallFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainCall>> {
    const params = {
      contactId: filters.contactId,
      cursor: pagination?.cursor ?? filters.cursor,
      limit: pagination?.limit ?? filters.limit ?? 20,
    }
    const response = await api.get<PaginatedResult<CallResponse>>(`/api/interactions/calls${qs(params)}`)
    return { ...response, data: response.data.map(toDomainCall) }
  },
  async getById(id: string): Promise<DomainCall> {
    return toDomainCall(await api.get<CallResponse>(`/api/interactions/calls/${id}`))
  },
  async create(data: CallCreateInput): Promise<DomainCall> {
    const response = await api.post<CallResponse>("/api/interactions/calls", {
      callType: data.callType,
      happenedAt: data.happenedAt,
      contactId: data.contactId,
      durationSeconds: data.durationSeconds,
      summary: data.summary,
    })
    return toDomainCall(response)
  },
}
