import { api } from "../../api/api-client"
import type { CustomerSegmentRepository } from "@/src/domain/crm/loyalty/customer-segment.repository"
import { CustomerSegment, type SegmentCreateInput } from "@/src/domain/crm/loyalty/customer-segment.entity"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import { LoyaltyProfile as DomainLoyaltyProfile } from "@/src/domain/crm/loyalty/loyalty-profile.entity"

export interface CustomerMetrics {
  churnRiskScore: number | null
  rfmScore: number | string | null
  npsScore: number | null
  customerSatisfactionScore: number | null
}

export interface LoyaltyProfile {
  id: string
  tenantId: string
  contactId: string
  createdAt: string
  updatedAt: string
  lastPurchaseDate?: string | null
  balance?: number
  points?: number
  tier?: string
  tierLevel?: string
  loyaltyPointsBalance?: number
  totalLifetimeValue?: number
  totalPurchasesCount?: number
  averageOrderValue?: number
  churnRiskScore?: number | null
  rfmScore?: number | string | null
  npsScore?: number | null
  customerSatisfactionScore?: number | null
  history?: Array<{
    id: string
    points: number
    type: 'EARN' | 'REDEEM'
    reason: string
    createdAt: string
  }>
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function dateOrThrow(value: unknown, fieldName: string): Date {
  const date = typeof value === 'string' || value instanceof Date ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) throw new TypeError(`Invalid segment ${fieldName}`)
  return date
}

function toCustomerSegment(value: unknown): CustomerSegment {
  if (!isRecord(value)) throw new TypeError('Segment response must be an object')
  const id = stringOrNull(value.id)
  const tenantId = stringOrNull(value.tenantId)
  const name = stringOrNull(value.name)
  if (!id || !tenantId || !name) throw new TypeError('Segment response is missing its identity fields')
  return CustomerSegment.create({
    tenantId,
    name,
    description: stringOrNull(value.description),
    isDynamic: value.isDynamic === true,
    rulesJson: value.rulesJson,
  }, id, dateOrThrow(value.createdAt, 'createdAt'), dateOrThrow(value.updatedAt, 'updatedAt'))
}

function toSegmentList(response: unknown): CustomerSegment[] {
  if (Array.isArray(response)) return response.map(toCustomerSegment)
  if (!isRecord(response)) throw new TypeError('Segment list response must be an array or object')
  const items = Array.isArray(response.data) ? response.data : response.items
  if (!Array.isArray(items)) throw new TypeError('Segment list response is missing data')
  return items.map(toCustomerSegment)
}

function toHistory(value: unknown): LoyaltyProfile['history'] {
  if (!Array.isArray(value)) return undefined
  return value.flatMap((entry): NonNullable<LoyaltyProfile['history']> => {
    if (!isRecord(entry)) return []
    const id = stringOrNull(entry.id)
    const points = numberOrNull(entry.points)
    const type = entry.type
    const reason = stringOrNull(entry.reason)
    const createdAt = stringOrNull(entry.createdAt)
    if (!id || points === null || (type !== 'EARN' && type !== 'REDEEM') || !reason || !createdAt) return []
    return [{ id, points, type, reason, createdAt }]
  })
}

export class ApiLoyaltyRepository implements CustomerSegmentRepository {
  async list(): Promise<PaginatedResult<CustomerSegment>> {
    return ApiLoyaltyRepository.list()
  }

  async create(data: SegmentCreateInput): Promise<CustomerSegment> {
    return ApiLoyaltyRepository.create(data)
  }

  async assignToSegment(segmentId: string, contactId: string): Promise<void> {
    return ApiLoyaltyRepository.assignToSegment(segmentId, contactId)
  }

  static async list(): Promise<PaginatedResult<CustomerSegment>> {
    const response = await api.get<unknown>('/api/loyalty/segments')
    return { data: toSegmentList(response), nextCursor: null }
  }

  static async listSegments(): Promise<CustomerSegment[]> {
    return (await this.list()).data
  }

  static async create(data: SegmentCreateInput): Promise<CustomerSegment> {
    const response = await api.post<unknown>('/api/loyalty/segments', data)
    return toCustomerSegment(response)
  }

  static async assignToSegment(segmentId: string, contactId: string): Promise<void> {
    await api.post<unknown>(`/api/loyalty/segments/${segmentId}/assign`, { contactId })
  }

  static async getProfile(contactId: string): Promise<LoyaltyProfile | null> {
    const response: unknown = await api.get<unknown>(`/api/loyalty/profiles/${contactId}`)
    if (!isRecord(response)) return null
    const id = stringOrNull(response.id)
    const tenantId = stringOrNull(response.tenantId)
    const createdAt = stringOrNull(response.createdAt)
    const updatedAt = stringOrNull(response.updatedAt)
    if (!id || !tenantId || !createdAt || !updatedAt) throw new TypeError("Loyalty profile response is missing identity or timestamp fields")
    const balance = numberOrNull(response.loyaltyPointsBalance) ?? numberOrNull(response.pointsBalance) ?? numberOrNull(response.balance)
    const tier = stringOrNull(response.tier) ?? stringOrNull(response.tierLevel) ?? undefined
    return {
      id,
      tenantId,
      contactId,
      createdAt,
      updatedAt,
      lastPurchaseDate: stringOrNull(response.lastPurchaseDate),
      loyaltyPointsBalance: balance ?? 0,
      ...(balance !== null ? { balance, points: balance } : {}),
      ...(tier ? { tier, tierLevel: tier } : {}),
      totalLifetimeValue: numberOrNull(response.totalLifetimeValue) ?? undefined,
      totalPurchasesCount: numberOrNull(response.totalPurchasesCount) ?? undefined,
      averageOrderValue: numberOrNull(response.averageOrderValue) ?? undefined,
      churnRiskScore: numberOrNull(response.churnRiskScore),
      rfmScore: numberOrNull(response.rfmScore) ?? stringOrNull(response.rfmScore),
      npsScore: numberOrNull(response.npsScore),
      customerSatisfactionScore: numberOrNull(response.customerSatisfactionScore),
      history: toHistory(response.history),
    }
  }

  static async getMetrics(contactId: string): Promise<CustomerMetrics> {
    const response: unknown = await api.get<unknown>(`/api/loyalty/metrics/${contactId}`)
    if (!isRecord(response)) throw new TypeError("Loyalty metrics response must be an object")
    return {
      churnRiskScore: numberOrNull(response.churnRiskScore),
      rfmScore: numberOrNull(response.rfmScore) ?? stringOrNull(response.rfmScore),
      npsScore: numberOrNull(response.npsScore),
      customerSatisfactionScore: numberOrNull(response.customerSatisfactionScore),
    }
  }

  private static toDomainProfile(profile: LoyaltyProfile): DomainLoyaltyProfile {
    return DomainLoyaltyProfile.create({
      tenantId: profile.tenantId,
      contactId: profile.contactId,
      loyaltyPointsBalance: profile.loyaltyPointsBalance,
      tierLevel: profile.tierLevel ?? profile.tier ?? 'BRONZE',
      totalLifetimeValue: profile.totalLifetimeValue ?? 0,
      totalPurchasesCount: profile.totalPurchasesCount ?? 0,
      averageOrderValue: profile.averageOrderValue ?? 0,
      lastPurchaseDate: profile.lastPurchaseDate ?? null,
    }, profile.id, profile.createdAt, profile.updatedAt)
  }

  static async getByContactId(contactId: string): Promise<DomainLoyaltyProfile | null> {
    const profile = await this.getProfile(contactId)
    return profile ? this.toDomainProfile(profile) : null
  }

  static async earnPoints(contactId: string, points: number): Promise<DomainLoyaltyProfile> {
    await api.post<unknown>(`/api/loyalty/profiles/${contactId}/earn`, { points })
    const profile = await this.getProfile(contactId)
    if (!profile) throw new Error("Loyalty profile was not found after earning points")
    return this.toDomainProfile(profile)
  }

  static async redeemPoints(contactId: string, points: number): Promise<DomainLoyaltyProfile> {
    await api.post<unknown>(`/api/loyalty/profiles/${contactId}/redeem`, { points })
    const profile = await this.getProfile(contactId)
    if (!profile) throw new Error("Loyalty profile was not found after redeeming points")
    return this.toDomainProfile(profile)
  }
}
