import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Company as DomainCompany, type CompanyCreateInput, type CompanyUpdateInput } from "@/src/domain/crm/companies/company.entity"

interface CompanyResponse {
  id: string
  tenantId: string
  name: string
  industry: string | null
  website: string | null
  phone?: string | null
  email?: string | null
  country?: string | null
  city?: string | null
  address?: string | null
  taxId: string | null
  numberOfEmployees: number | null
  annualRevenue: number | null
  description: string | null
  parentCompanyId: string | null
  linkedinUrl?: string | null
  logoUrl?: string | null
  lifecycleStage?: string | null
  tier?: string | null
  healthScore?: number | null
  createdAt: string
  updatedAt: string
}

export type Company = DomainCompany

export interface CompanyFilters {
  tenantId?: string
  search?: string
  cursor?: string
  limit?: number
}

function toDomainCompany(response: CompanyResponse): DomainCompany {
  return DomainCompany.create({
    tenantId: response.tenantId,
    name: response.name,
    industry: response.industry,
    website: response.website,
    phone: response.phone ?? null,
    email: response.email ?? null,
    country: response.country ?? null,
    city: response.city ?? null,
    address: response.address ?? null,
    taxId: response.taxId,
    numberOfEmployees: response.numberOfEmployees,
    annualRevenue: response.annualRevenue,
    description: response.description,
    parentCompanyId: response.parentCompanyId,
    linkedinUrl: response.linkedinUrl ?? null,
    logoUrl: response.logoUrl ?? null,
    lifecycleStage: response.lifecycleStage ?? "PROSPECT",
    tier: response.tier ?? "TIER_2",
    healthScore: response.healthScore ?? 100,
  }, response.id, response.createdAt, response.updatedAt)
}

export const ApiCompanyRepository = {
  async list(filters: CompanyFilters = {}, pagination?: { limit?: number; cursor?: string } | Pagination): Promise<PaginatedResult<DomainCompany>> {
    const params = { ...filters, cursor: pagination?.cursor ?? undefined, limit: pagination?.limit ?? 20 }
    const response = await api.get<PaginatedResult<CompanyResponse>>(`/api/companies${qs(params)}`)
    return { ...response, data: response.data.map(toDomainCompany) }
  },
  async getById(id: string): Promise<DomainCompany> {
    return toDomainCompany(await api.get<CompanyResponse>(`/api/companies/${id}`))
  },
  async create(data: CompanyCreateInput): Promise<DomainCompany> {
    return toDomainCompany(await api.post<CompanyResponse>("/api/companies", data))
  },
  async update(id: string, data: CompanyUpdateInput): Promise<DomainCompany> {
    return toDomainCompany(await api.put<CompanyResponse>(`/api/companies/${id}`, data))
  },
  async delete(id: string): Promise<void> {
    return api.delete(`/api/companies/${id}`)
  },
}
