import type { Repository } from "../common/repositories/repository.interface"
import type { Tag, TagCreateInput, TagUpdateInput } from "./tag.entity"

export interface TagFilters {
  tenantId?: string
  search?: string
  cursor?: string
  limit?: number
  cursor?: string
  limit?: number
}

export type TagRepository = Repository<Tag, TagCreateInput, TagUpdateInput, TagFilters>
