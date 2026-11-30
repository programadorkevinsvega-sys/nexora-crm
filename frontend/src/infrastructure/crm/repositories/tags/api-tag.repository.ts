import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Tag as DomainTag, type TagCreateInput, type TagUpdateInput } from "@/src/domain/crm/tags/tag.entity"
import type { TagFilters } from "@/src/domain/crm/tags/tag.repository"

interface TagResponse {
  id: string
  tenantId: string
  name: string
  color: string | null
  createdAt: string
  updatedAt: string
}

export type Tag = DomainTag

function toDomainTag(response: TagResponse): DomainTag {
  return DomainTag.create({
    tenantId: response.tenantId,
    name: response.name,
    color: response.color ?? "#E2E8F0",
  }, response.id, response.createdAt, response.updatedAt)
}

export const ApiTagRepository = {
  async list(filters: TagFilters = {}, pagination?: Pagination): Promise<PaginatedResult<DomainTag>> {
    const params = {
      ...filters,
      cursor: pagination?.cursor ?? filters.cursor,
      limit: pagination?.limit ?? filters.limit ?? 20,
    }
    const response = await api.get<PaginatedResult<TagResponse>>(`/api/tags${qs(params)}`)
    return { ...response, data: response.data.map(toDomainTag) }
  },
  async getById(id: string): Promise<DomainTag> {
    return toDomainTag(await api.get<TagResponse>(`/api/tags/${id}`))
  },
  async create(data: TagCreateInput): Promise<DomainTag> {
    return toDomainTag(await api.post<TagResponse>("/api/tags", data))
  },
  async update(id: string, data: TagUpdateInput): Promise<DomainTag> {
    return toDomainTag(await api.put<TagResponse>(`/api/tags/${id}`, data))
  },
  async delete(id: string): Promise<void> {
    return api.delete(`/api/tags/${id}`)
  },
}
