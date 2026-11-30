import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import type { TaskFilters } from "@/src/domain/crm/tasks/task.repository"
import { Task as DomainTask, type TaskProps, type TaskCreateInput, type TaskUpdateInput } from "@/src/domain/crm/tasks/task.entity"

interface TaskResponse {
  id: string
  tenantId: string
  contactId: string | null
  companyId: string | null
  dealId: string | null
  title: string
  description: string | null
  dueDate: string
  isCompleted: boolean
  assignedUserId: string
  createdAt: string
  updatedAt: string
}

function toDomainTask(response: TaskResponse): DomainTask {
  const props: TaskProps = {
    tenantId: response.tenantId,
    contactId: response.contactId,
    companyId: response.companyId,
    dealId: response.dealId,
    title: response.title,
    description: response.description,
    dueDate: response.dueDate,
    isCompleted: response.isCompleted,
    assignedUserId: response.assignedUserId,
  }
  return new DomainTask(response.id, response.createdAt, response.updatedAt, props)
}

export const ApiTaskRepository = {
  async list(filters: TaskFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainTask>> {
    const params = { ...filters, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<TaskResponse>>(`/api/interactions/tasks${qs(params)}`)
    return { ...response, data: response.data.map(toDomainTask) }
  },
  async getById(id: string): Promise<DomainTask> {
    return toDomainTask(await api.get<TaskResponse>(`/api/interactions/tasks/${id}`))
  },
  async create(data: TaskCreateInput): Promise<DomainTask> {
    const response = await api.post<TaskResponse>("/api/interactions/tasks", {
      title: data.title,
      dueDate: data.dueDate,
      assignedUserId: data.assignedUserId,
      contactId: data.contactId,
      companyId: data.companyId,
      dealId: data.dealId,
      description: data.description,
      isCompleted: data.isCompleted,
    })
    return toDomainTask(response)
  },
  async update(id: string, data: TaskUpdateInput): Promise<DomainTask> {
    await api.put<{ id: string }>(`/api/interactions/tasks/${id}`, data)
    return this.getById(id)
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/api/interactions/tasks/${id}`)
  },
}
