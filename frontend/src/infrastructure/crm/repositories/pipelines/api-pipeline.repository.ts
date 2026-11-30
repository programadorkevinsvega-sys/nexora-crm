import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Pipeline as DomainPipeline, type PipelineCreateInput, type PipelineUpdateInput } from "@/src/domain/crm/pipelines/pipeline.entity"
import type { PipelineBoard } from "@/src/domain/crm/pipelines/pipeline.entity"
import type { PipelineFilters } from "@/src/domain/crm/pipelines/pipeline.repository"
import { Stage, type StageCreateInput } from "@/src/domain/crm/pipelines/stage.entity"

export interface PipelineStage {
  id: string
  pipelineId: string
  name: string
  order: number
  color: string | null
  probabilityPercent: number | null
}

interface PipelineResponse {
  id: string
  tenantId: string
  name: string
  createdAt: string
}

export type Pipeline = DomainPipeline
export type { PipelineCreateInput, PipelineUpdateInput, PipelineFilters }

function toDomainPipeline(response: PipelineResponse): DomainPipeline {
  return DomainPipeline.create({
    tenantId: response.tenantId,
    name: response.name,
    description: null,
  }, response.id, response.createdAt, response.createdAt)
}

export const ApiPipelineRepository = {
  async list(filters: PipelineFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainPipeline>> {
    const params = { ...filters, cursor: pagination?.cursor ?? undefined, limit: pagination?.limit ?? 20 }
    const response = await api.get<PaginatedResult<PipelineResponse> | PipelineResponse[] | null>(`/api/pipelines${qs(params)}`)
    if (Array.isArray(response)) return { data: response.map(toDomainPipeline), nextCursor: null }
    if (response && Array.isArray(response.data)) return { data: response.data.map(toDomainPipeline), nextCursor: response.nextCursor ?? null }
    return { data: [], nextCursor: null }
  },
  async getById(id: string): Promise<DomainPipeline> {
    const board = await this.getBoard(id)
    return toDomainPipeline({ id: board.id, tenantId: board.tenantId, name: board.name, createdAt: board.createdAt })
  },
  async create(data: PipelineCreateInput): Promise<DomainPipeline> {
    return toDomainPipeline(await api.post<PipelineResponse>("/api/pipelines", { name: data.name }))
  },
  async update(id: string, data: PipelineUpdateInput): Promise<DomainPipeline> {
    await api.put<{ id: string }>(`/api/pipelines/${id}`, { name: data.name })
    return this.getById(id)
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/api/pipelines/${id}`)
  },
  async getBoard(id: string): Promise<PipelineBoard> {
    return api.get<PipelineBoard>(`/api/pipelines/${id}`)
  },
  async createStage(pipelineId: string, data: Omit<StageCreateInput, "pipelineId">): Promise<Stage> {
    const response = await api.post<{ id: string; name: string; displayOrder: number; probabilityPercent: number; createdAt: string }>(`/api/pipelines/${pipelineId}/stages`, {
      name: data.name,
      displayOrder: data.order,
      probabilityPercent: data.probability,
    })
    return Stage.create({ pipelineId, name: response.name, order: response.displayOrder, color: data.color ?? null, probability: response.probabilityPercent }, response.id, response.createdAt, response.createdAt)
  },
  async reorderStages(pipelineId: string, stageIds: string[]): Promise<void> {
    await api.put<{ id: string }>(`/api/pipelines/${pipelineId}/stages/reorder`, { stageIds })
  },
}
