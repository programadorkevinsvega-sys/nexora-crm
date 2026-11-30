import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import type { SalesTeamFilters } from "@/src/domain/crm/sales-teams/sales-team.repository"
import { SalesTeam as DomainSalesTeam, type SalesTeamCreateInput, type SalesTeamUpdateInput } from "@/src/domain/crm/sales-teams/sales-team.entity"
import { SalesQuota as DomainSalesQuota, type SalesQuotaCreateInput } from "@/src/domain/crm/sales-teams/sales-quota.entity"

interface SalesTeamResponse {
  id: string
  tenantId: string
  name: string
  managerUserId: string | null
  monthlyTarget: number | null
  createdAt: string
  updatedAt: string
}

interface SalesTeamWithMembersResponse extends SalesTeamResponse {
  members: Array<{ userId: string }>
}

interface SalesQuotaResponse {
  id: string
  tenantId: string
  userId: string
  teamId: string | null
  periodMonth: number
  periodYear: number
  targetAmount: number
  achievedAmount: number | null
  createdAt: string
  updatedAt: string
}

function toDomainTeam(response: SalesTeamResponse): DomainSalesTeam {
  return DomainSalesTeam.create({
    tenantId: response.tenantId,
    name: response.name,
    managerUserId: response.managerUserId,
    monthlyTarget: response.monthlyTarget,
  }, response.id, response.createdAt, response.updatedAt)
}

function toDomainQuota(response: SalesQuotaResponse): DomainSalesQuota {
  return DomainSalesQuota.create({
    tenantId: response.tenantId,
    userId: response.userId,
    teamId: response.teamId,
    periodMonth: response.periodMonth,
    periodYear: response.periodYear,
    targetAmount: response.targetAmount,
    achievedAmount: response.achievedAmount,
  }, response.id, response.createdAt, response.updatedAt)
}

export const ApiSalesTeamRepository = {
  async list(filters: SalesTeamFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainSalesTeam>> {
    const params = { search: filters.search, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<SalesTeamResponse>>(`/api/sales-teams${qs(params)}`)
    return { ...response, data: response.data.map(toDomainTeam) }
  },
  async getById(id: string): Promise<DomainSalesTeam> {
    return toDomainTeam(await api.get<SalesTeamResponse>(`/api/sales-teams/${id}`))
  },
  async create(data: SalesTeamCreateInput): Promise<DomainSalesTeam> {
    const response = await api.post<SalesTeamResponse>("/api/sales-teams", {
      name: data.name,
      managerUserId: data.managerUserId,
      monthlyTarget: data.monthlyTarget,
    })
    return toDomainTeam(response)
  },
  async update(id: string, data: SalesTeamUpdateInput): Promise<DomainSalesTeam> {
    await api.put<{ id: string }>(`/api/sales-teams/${id}`, data)
    return this.getById(id)
  },
  async delete(id: string): Promise<void> {
    await api.delete(`/api/sales-teams/${id}`)
  },
  async listQuotas(teamId: string, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainSalesQuota>> {
    const params = { cursor: pagination?.cursor ?? undefined, limit: pagination?.limit ?? 20 }
    const response = await api.get<PaginatedResult<SalesQuotaResponse>>(`/api/sales-teams/${teamId}/quotas${qs(params)}`)
    return { ...response, data: response.data.map(toDomainQuota) }
  },
  async createQuota(teamId: string, data: SalesQuotaCreateInput): Promise<DomainSalesQuota> {
    const response = await api.post<SalesQuotaResponse>(`/api/sales-teams/${teamId}/quotas`, {
      userId: data.userId,
      periodMonth: data.periodMonth,
      periodYear: data.periodYear,
      targetAmount: data.targetAmount,
    })
    return toDomainQuota(response)
  },
  async listMembers(teamId: string): Promise<string[]> {
    const response = await api.get<SalesTeamWithMembersResponse>(`/api/sales-teams/${teamId}`)
    return response.members.map((member) => member.userId)
  },
  async addMember(teamId: string, userId: string): Promise<void> {
    await api.post<{ teamId: string; userId: string }>(`/api/sales-teams/${teamId}/members`, { userId })
  },
  async removeMember(teamId: string, userId: string): Promise<void> {
    await api.delete(`/api/sales-teams/${teamId}/members/${userId}`)
  },
}
