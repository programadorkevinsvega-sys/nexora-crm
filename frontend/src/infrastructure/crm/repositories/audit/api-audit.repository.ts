import { api, qs } from "../../api/api-client"

export interface AuditLogItem {
  id: string
  tenantId: string | null
  entityType: string
  entityId: string
  action: string
  fieldName: string | null
  oldValue: string | null
  newValue: string | null
  changedByUserId: string | null
  moduleName: string | null
  correlationId: string | null
  ipAddress: string | null
  userAgent: string | null
  metadataJson: Record<string, unknown> | null
  createdAt: string
}

export interface AuditStats {
  totalLogs: number
  byAction: Record<string, number>
  byModule: Record<string, number>
}

interface AuditLogsResponse {
  data: AuditLogItem[]
  nextCursor: string | null
}

export class ApiAuditRepository {
  static async listLogs(filters?: {
    entityType?: string
    action?: string
    moduleName?: string
    limit?: number
    cursor?: string
  }): Promise<AuditLogsResponse> {
    const query = qs({
      entityType: filters?.entityType,
      action: filters?.action,
      moduleName: filters?.moduleName,
      limit: filters?.limit,
      cursor: filters?.cursor,
    })
    const response = await api.get<AuditLogsResponse | AuditLogItem[]>(`/api/audit/logs${query}`)
    if (Array.isArray(response)) return { data: response, nextCursor: null }
    return response
  }

  static async getStats(): Promise<AuditStats> {
    return api.get<AuditStats>('/api/audit/stats')
  }
}
