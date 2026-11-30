import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Affiliate as DomainAffiliate, type AffiliateCreateInput } from "@/src/domain/crm/affiliates/affiliate.entity"
import { AffiliateProgram as DomainAffiliateProgram, type ProgramCreateInput, type ProgramUpdateInput } from "@/src/domain/crm/affiliates/affiliate-program.entity"
import type { AffiliateFilters } from "@/src/domain/crm/affiliates/affiliate.repository"
import { AffiliateCommission as DomainCommission, type CommissionCreateInput } from "@/src/domain/crm/affiliates/affiliate-commission.entity"
import type { CommissionFilters } from "@/src/domain/crm/affiliates/affiliate-commission.repository"
import { AffiliatePayout as DomainPayout, type PayoutCreateInput } from "@/src/domain/crm/affiliates/affiliate-payout.entity"
import type { PayoutFilters } from "@/src/domain/crm/affiliates/affiliate-payout.repository"

interface AffiliateProgramResponse {
  id: string
  tenantId: string
  name: string
  commissionType: string
  commissionValue: number
  cookieDurationDays: number | null
  isMultiLevel: boolean | null
  maxMlmLevels: number | null
  isActive: boolean | null
  createdAt: string
  updatedAt: string
}

interface AffiliateResponse {
  id: string
  tenantId: string
  programId: string
  customerId: string
  referralCode: string
  referralLink: string
  parentAffiliateId: string | null
  mlmLevel: number | null
  status: string | null
  totalEarnings: number | null
  createdAt: string
  updatedAt: string
}

export interface Commission {
  id: string
  tenantId?: string
  affiliateId: string
  sourceOrderId: string
  commissionAmount: number
  mlmLevelEarned: number | null
  status: string | null
  approvedAt: string | null
  createdAt: string
}

export interface Payout {
  id: string
  tenantId?: string
  affiliateId: string
  amount: number
  paymentMethod: string | null
  paymentReference: string | null
  status: string | null
  paidAt: string | null
  createdAt: string
}

interface CommissionResponse extends Commission {
  tenantId: string
}

interface PayoutResponse extends Payout {
  tenantId: string
}

export type Affiliate = DomainAffiliate
export type AffiliateProgram = DomainAffiliateProgram
export type AffiliateProgramCreateInput = ProgramCreateInput
export type AffiliateProgramUpdateInput = ProgramUpdateInput
export type { AffiliateCreateInput, AffiliateFilters, CommissionCreateInput, PayoutCreateInput }

function toDomainAffiliate(response: AffiliateResponse): DomainAffiliate {
  return DomainAffiliate.create({
    tenantId: response.tenantId,
    programId: response.programId,
    customerId: response.customerId,
    referralCode: response.referralCode,
    referralLink: response.referralLink,
    parentAffiliateId: response.parentAffiliateId,
    mlmLevel: response.mlmLevel,
    status: response.status ?? "ACTIVE",
    totalEarnings: response.totalEarnings,
  }, response.id, response.createdAt, response.updatedAt)
}

function toDomainProgram(response: AffiliateProgramResponse): DomainAffiliateProgram {
  return DomainAffiliateProgram.create({
    tenantId: response.tenantId,
    name: response.name,
    commissionType: response.commissionType,
    commissionValue: response.commissionValue,
    cookieDurationDays: response.cookieDurationDays,
    isMultiLevel: response.isMultiLevel ?? false,
    maxMlmLevels: response.maxMlmLevels,
    isActive: response.isActive ?? true,
  }, response.id, response.createdAt, response.updatedAt)
}

function toDomainCommission(response: CommissionResponse): DomainCommission {
  return DomainCommission.create({
    tenantId: response.tenantId,
    affiliateId: response.affiliateId,
    sourceOrderId: response.sourceOrderId,
    commissionAmount: response.commissionAmount,
    mlmLevelEarned: response.mlmLevelEarned,
    status: response.status ?? "PENDING",
    approvedAt: response.approvedAt,
  }, response.id, response.createdAt, response.createdAt)
}

function toDomainPayout(response: PayoutResponse): DomainPayout {
  return DomainPayout.create({
    tenantId: response.tenantId,
    affiliateId: response.affiliateId,
    amount: response.amount,
    paymentMethod: response.paymentMethod,
    paymentReference: response.paymentReference,
    status: response.status ?? "PENDING",
    paidAt: response.paidAt,
  }, response.id, response.createdAt, response.createdAt)
}

export const ApiAffiliateRepository = {
  async list(filters: AffiliateFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainAffiliate>> {
    const params = {
      programId: filters.programId,
      status: filters.status,
      cursor: pagination?.cursor ?? filters.cursor,
      limit: pagination?.limit ?? filters.limit ?? 20,
    }
    const response = await api.get<PaginatedResult<AffiliateResponse>>(`/api/affiliates${qs(params)}`)
    return { ...response, data: response.data.map(toDomainAffiliate) }
  },
  async getById(id: string): Promise<DomainAffiliate> {
    return toDomainAffiliate(await api.get<AffiliateResponse>(`/api/affiliates/${id}`))
  },
  async create(data: AffiliateCreateInput): Promise<DomainAffiliate> {
    const response = await api.post<AffiliateResponse>("/api/affiliates", {
      programId: data.programId,
      customerId: data.customerId,
      referralCode: data.referralCode,
      referralLink: data.referralLink,
      parentAffiliateId: data.parentAffiliateId,
      mlmLevel: data.mlmLevel,
      status: data.status,
    })
    return toDomainAffiliate(response)
  },
  async update(_id: string, _data: Record<string, never>): Promise<DomainAffiliate> {
    throw new Error("Affiliate update is not supported by the current API")
  },
  async delete(_id: string): Promise<void> {
    throw new Error("Affiliate deletion is not supported by the current API")
  },
  async listPrograms(filters: { isActive?: boolean; tenantId?: string; search?: string; cursor?: string; limit?: number } = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainAffiliateProgram>> {
    const params = { search: filters.search, isActive: filters.isActive, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<AffiliateProgramResponse>>(`/api/affiliates/programs${qs(params)}`)
    return { ...response, data: response.data.map(toDomainProgram) }
  },
  async getProgramById(id: string): Promise<DomainAffiliateProgram> {
    return toDomainProgram(await api.get<AffiliateProgramResponse>(`/api/affiliates/programs/${id}`))
  },
  async createProgram(data: ProgramCreateInput): Promise<DomainAffiliateProgram> {
    const response = await api.post<AffiliateProgramResponse>("/api/affiliates/programs", {
      name: data.name,
      commissionType: data.commissionType,
      commissionValue: data.commissionValue,
      cookieDurationDays: data.cookieDurationDays,
      isMultiLevel: data.isMultiLevel,
      maxMlmLevels: data.maxMlmLevels,
      isActive: data.isActive,
    })
    return toDomainProgram(response)
  },
  async updateProgram(id: string, data: ProgramUpdateInput): Promise<DomainAffiliateProgram> {
    await api.put<{ id: string }>(`/api/affiliates/programs/${id}`, data)
    return this.getProgramById(id)
  },
  async deleteProgram(id: string): Promise<void> {
    throw new Error(`Affiliate program deletion is not supported by the current API (id: ${id})`)
  },
  async listAffiliates(filters: AffiliateFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainAffiliate>> {
    return this.list(filters, pagination)
  },
  async getAffiliateById(id: string): Promise<DomainAffiliate> {
    return this.getById(id)
  },
  async createAffiliate(data: AffiliateCreateInput): Promise<DomainAffiliate> {
    return this.create(data)
  },
  async listCommissions(affiliateId: string, filters: CommissionFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<Commission>> {
    const params = { status: filters.status, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    return api.get<PaginatedResult<Commission>>(`/api/affiliates/${affiliateId}/commissions${qs(params)}`)
  },
  async listPayouts(affiliateId: string, filters: PayoutFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<Payout>> {
    const params = { status: filters.status, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    return api.get<PaginatedResult<Payout>>(`/api/affiliates/${affiliateId}/payouts${qs(params)}`)
  },
}

export const ApiAffiliateProgramRepository = {
  async list(filters: { isActive?: boolean; tenantId?: string; search?: string; cursor?: string; limit?: number } = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainAffiliateProgram>> {
    return ApiAffiliateRepository.listPrograms(filters, pagination)
  },
  async getById(id: string): Promise<DomainAffiliateProgram> {
    return ApiAffiliateRepository.getProgramById(id)
  },
  async create(data: ProgramCreateInput): Promise<DomainAffiliateProgram> {
    return ApiAffiliateRepository.createProgram(data)
  },
  async update(id: string, data: ProgramUpdateInput): Promise<DomainAffiliateProgram> {
    return ApiAffiliateRepository.updateProgram(id, data)
  },
  async delete(id: string): Promise<void> {
    return ApiAffiliateRepository.deleteProgram(id)
  },
}

export const ApiCommissionRepository = {
  async listByAffiliateId(affiliateId: string, filters: CommissionFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainCommission>> {
    const params = { status: filters.status, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<CommissionResponse>>(`/api/affiliates/${affiliateId}/commissions${qs(params)}`)
    return { ...response, data: response.data.map(toDomainCommission) }
  },
  async create(data: CommissionCreateInput): Promise<DomainCommission> {
    const response = await api.post<CommissionResponse>(`/api/affiliates/${data.affiliateId}/commissions`, {
      sourceOrderId: data.sourceOrderId,
      commissionAmount: data.commissionAmount,
      mlmLevelEarned: data.mlmLevelEarned,
      status: data.status,
    })
    return toDomainCommission(response)
  },
}

export const ApiPayoutRepository = {
  async listByAffiliateId(affiliateId: string, filters: PayoutFilters = {}, pagination?: Pagination | { cursor?: string; limit?: number }): Promise<PaginatedResult<DomainPayout>> {
    const params = { status: filters.status, cursor: pagination?.cursor ?? filters.cursor, limit: pagination?.limit ?? filters.limit ?? 20 }
    const response = await api.get<PaginatedResult<PayoutResponse>>(`/api/affiliates/${affiliateId}/payouts${qs(params)}`)
    return { ...response, data: response.data.map(toDomainPayout) }
  },
  async create(data: PayoutCreateInput): Promise<DomainPayout> {
    const response = await api.post<PayoutResponse>(`/api/affiliates/${data.affiliateId}/payouts`, {
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      paymentReference: data.paymentReference,
      status: data.status,
    })
    return toDomainPayout(response)
  },
}
