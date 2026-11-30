import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import type { NoteFilters } from "@/src/domain/crm/notes/note.repository"
import { Note as DomainNote, type NoteProps, type NoteCreateInput, type NoteUpdateInput } from "@/src/domain/crm/notes/note.entity"

interface NoteResponse extends NoteProps {
  id: string
  createdAt: string
  updatedAt: string
}

function toDomainNote(response: NoteResponse): DomainNote {
  return new DomainNote(response.id, response.createdAt, response.updatedAt, {
    tenantId: response.tenantId,
    contactId: response.contactId,
    companyId: response.companyId,
    dealId: response.dealId,
    content: response.content,
    authorUserId: response.authorUserId,
  })
}

export const ApiNoteRepository = {
  async list(filters: NoteFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainNote>> {
    const params = {
      contactId: filters.contactId,
      companyId: filters.companyId,
      dealId: filters.dealId,
      cursor: pagination?.cursor ?? filters.cursor,
      limit: pagination?.limit ?? filters.limit ?? 20,
    }
    const response = await api.get<PaginatedResult<NoteResponse>>(`/api/interactions/notes${qs(params)}`)
    return { ...response, data: response.data.map(toDomainNote) }
  },
  async getById(id: string): Promise<DomainNote> {
    return toDomainNote(await api.get<NoteResponse>(`/api/interactions/notes/${id}`))
  },
  async create(data: NoteCreateInput): Promise<DomainNote> {
    const response = await api.post<NoteResponse>("/api/interactions/notes", {
      content: data.content,
      contactId: data.contactId,
      companyId: data.companyId,
      dealId: data.dealId,
    })
    return toDomainNote(response)
  },
  async update(id: string, data: NoteUpdateInput): Promise<DomainNote> {
    await api.put<{ id: string }>(`/api/interactions/notes/${id}`, data)
    return this.getById(id)
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/api/interactions/notes/${id}`)
  },
}
