import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import type { TicketReply, TicketReplyCreateInput } from "@/src/domain/crm/support-tickets/ticket-reply.entity"

interface TicketRepliesResponse {
  data: TicketReply[]
  nextCursor: string | null
}

export const ApiTicketReplyRepository = {
  async list(filters: { ticketId?: string } = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<TicketReply>> {
    return ApiTicketReplyRepository.listByTicketId(filters.ticketId ?? '', pagination)
  },
  async listByTicketId(ticketId: string, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<TicketReply>> {
    const params = { cursor: pagination?.cursor ?? undefined, limit: pagination?.limit ?? 20 }
    const response = await api.get<TicketRepliesResponse | TicketReply[]>(`/api/support-tickets/${ticketId}/replies${qs(params)}`)
    if (Array.isArray(response)) return { data: response, nextCursor: null }
    return { data: response.data, nextCursor: response.nextCursor }
  },
  async create(data: TicketReplyCreateInput): Promise<TicketReply> {
    return api.post<TicketReply>(`/api/support-tickets/${data.ticketId}/replies`, { authorType: data.authorType, authorId: data.authorId, message: data.message, isInternalNote: data.isInternalNote })
  },
}
