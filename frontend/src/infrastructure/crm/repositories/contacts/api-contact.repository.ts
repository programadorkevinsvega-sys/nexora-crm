import { api, qs } from "../../api/api-client"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { Contact as DomainContact, type ContactCreateInput, type ContactUpdateInput } from "@/src/domain/crm/contacts/contact.entity"

interface ContactResponse {
  id: string
  tenantId: string
  companyId: string | null
  firstName: string
  lastName: string | null
  identificationType: string | null
  identificationNumber: string | null
  verificationDigit: string | null
  email: string | null
  phone: string | null
  whatsappNumber?: string | null
  linkedinUrl?: string | null
  birthDate: string | null
  streetAddress: string | null
  city: string | null
  stateProvince: string | null
  postalCode: string | null
  country: string | null
  latitude: string | null
  longitude: string | null
  timezone?: string | null
  preferredLanguage?: string | null
  nickname: string | null
  gender: string | null
  isStarred: boolean
  isDeceased: boolean
  stayInTouchFrequencyDays: number | null
  lastTalkedToAt: string | null
  taxRegime: string | null
  isTaxLiable: boolean
  jobTitle: string | null
  leadSource: string | null
  leadStatus: string
  leadScore?: number
  loyaltyPoints: number
  avatarUrl: string | null
  assignedUserId?: string | null
  unsubscribedAt?: string | null
  metadata: Record<string, unknown>
  customFields?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export type Contact = DomainContact

export interface ContactFilters {
  companyId?: string
  tenantId?: string
  search?: string
  leadStatus?: string
  isStarred?: boolean
  assignedUserId?: string
  scope?: string
  cursor?: string
  limit?: number
}

function toDomainContact(response: ContactResponse): DomainContact {
  const input: ContactCreateInput = {
    tenantId: response.tenantId,
    companyId: response.companyId,
    firstName: response.firstName,
    lastName: response.lastName,
    identificationType: response.identificationType,
    identificationNumber: response.identificationNumber,
    verificationDigit: response.verificationDigit,
    email: response.email,
    phone: response.phone,
    whatsappNumber: response.whatsappNumber ?? null,
    linkedinUrl: response.linkedinUrl ?? null,
    birthDate: response.birthDate,
    streetAddress: response.streetAddress,
    city: response.city,
    stateProvince: response.stateProvince,
    postalCode: response.postalCode,
    country: response.country,
    latitude: response.latitude,
    longitude: response.longitude,
    timezone: response.timezone ?? "America/Bogota",
    preferredLanguage: response.preferredLanguage ?? "ES",
    nickname: response.nickname,
    gender: response.gender,
    isStarred: response.isStarred,
    isDeceased: response.isDeceased,
    stayInTouchFrequencyDays: response.stayInTouchFrequencyDays,
    lastTalkedToAt: response.lastTalkedToAt,
    taxRegime: response.taxRegime,
    isTaxLiable: response.isTaxLiable,
    jobTitle: response.jobTitle,
    leadSource: response.leadSource,
    leadStatus: response.leadStatus,
    leadScore: response.leadScore ?? 0,
    loyaltyPoints: response.loyaltyPoints,
    avatarUrl: response.avatarUrl,
    assignedUserId: response.assignedUserId ?? null,
    unsubscribedAt: response.unsubscribedAt ?? null,
    metadata: response.metadata,
    customFields: response.customFields ?? {},
  }
  return DomainContact.create(input, response.id, response.createdAt, response.updatedAt)
}

export const ApiContactRepository = {
  async list(filters: ContactFilters = {}, pagination?: { cursor?: string; limit?: number } | Pagination): Promise<PaginatedResult<DomainContact>> {
    const params = { ...filters, cursor: pagination?.cursor ?? undefined, limit: pagination?.limit ?? 20 }
    const response = await api.get<PaginatedResult<ContactResponse>>(`/api/contacts${qs(params)}`)
    return { ...response, data: response.data.map(toDomainContact) }
  },
  async getById(id: string): Promise<DomainContact> {
    return toDomainContact(await api.get<ContactResponse>(`/api/contacts/${id}`))
  },
  async create(data: ContactCreateInput): Promise<DomainContact> {
    return toDomainContact(await api.post<ContactResponse>("/api/contacts", data))
  },
  async update(id: string, data: ContactUpdateInput): Promise<DomainContact> {
    return toDomainContact(await api.put<ContactResponse>(`/api/contacts/${id}`, data))
  },
  async delete(id: string): Promise<void> {
    return api.delete(`/api/contacts/${id}`)
  },
}
