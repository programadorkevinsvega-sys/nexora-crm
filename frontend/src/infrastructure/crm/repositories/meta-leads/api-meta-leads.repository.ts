import { api } from "../../api/api-client"
import type { MetaIntegration, MetaConfigUpdate, MetaLeadAdLog, MetaLeadForm, SimulateMetaLead } from "@crm/contracts"

interface SimulateMetaLeadResult {
  success: boolean
  contactId: string
  dealId: string | null
  log: MetaLeadAdLog
}

export const ApiMetaLeadsRepository = {
  async getStatus(): Promise<MetaIntegration> {
    return api.get<MetaIntegration>("/api/integrations/facebook/status")
  },

  async getOAuthUrl(redirectUri?: string, appId?: string): Promise<{ url: string; state: string }> {
    const params = new URLSearchParams()
    if (redirectUri) params.set("redirectUri", redirectUri)
    if (appId) params.set("appId", appId)
    const qs = params.toString() ? `?${params.toString()}` : ""
    return api.get<{ url: string; state: string }>(`/api/integrations/facebook/oauth-url${qs}`)
  },

  async handleCallback(code: string): Promise<MetaIntegration> {
    return api.post<MetaIntegration>("/api/integrations/facebook/oauth-callback", { code })
  },

  async fetchPages(accessToken: string): Promise<{
    pages: Array<{ id: string; name: string; access_token?: string; category?: string }>
    adAccounts: Array<{ id: string; name: string }>
  }> {
    return api.post("/api/integrations/facebook/fetch-pages", { accessToken })
  },

  async connectAccount(dto: {
    pageId: string
    pageName: string
    pageAccessToken?: string
    adAccountId?: string
    adAccountName?: string
    userAccessToken?: string
    metaAppId?: string
  }): Promise<MetaIntegration> {
    return api.post<MetaIntegration>("/api/integrations/facebook/connect", dto)
  },

  async updateConfig(dto: MetaConfigUpdate): Promise<MetaIntegration> {
    return api.post<MetaIntegration>("/api/integrations/facebook/config", dto)
  },

  async syncForms(): Promise<MetaLeadForm[]> {
    return api.post<MetaLeadForm[]>("/api/integrations/facebook/sync-forms", {})
  },

  async disconnect(): Promise<{ success: boolean }> {
    return api.post<{ success: boolean }>("/api/integrations/facebook/disconnect", {})
  },

  async listLogs(): Promise<MetaLeadAdLog[]> {
    return api.get<MetaLeadAdLog[]>("/api/integrations/facebook/logs")
  },

  async simulateLead(dto: SimulateMetaLead): Promise<SimulateMetaLeadResult> {
    return api.post<SimulateMetaLeadResult>("/api/integrations/facebook/simulate", dto)
  },
}
