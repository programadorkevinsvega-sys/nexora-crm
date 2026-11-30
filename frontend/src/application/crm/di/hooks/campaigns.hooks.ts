"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { container } from "../container"
import { DI_TOKENS } from "../tokens"
import { useToastStore } from "@/src/presentation/components/toast"
import { unwrap } from "./unwrap"
import type { ListCampaignsUseCase } from "../../campaigns/queries/list-campaigns.use-case"
import type { GetCampaignUseCase } from "../../campaigns/queries/get-campaign.use-case"
import type { CreateCampaignUseCase } from "../../campaigns/use-cases/create-campaign.use-case"
import type { UpdateCampaignUseCase } from "../../campaigns/use-cases/update-campaign.use-case"
import type { DeleteCampaignUseCase } from "../../campaigns/use-cases/delete-campaign.use-case"
import type { ListCampaignMembersUseCase } from "../../campaigns/queries/list-campaign-members.use-case"
import type { AddCampaignMemberUseCase } from "../../campaigns/use-cases/add-campaign-member.use-case"

export function useCampaignsList(params?: Parameters<ListCampaignsUseCase["execute"]>[0]) {
  return useQuery({ queryKey: ["campaigns", "list", params], queryFn: async () => unwrap(await container.resolve<ListCampaignsUseCase>(DI_TOKENS.ListCampaigns).execute(params)) })
}
export function useCampaign(id: string) {
  return useQuery({ queryKey: ["campaigns", id], queryFn: async () => unwrap(await container.resolve<GetCampaignUseCase>(DI_TOKENS.GetCampaign).execute(id)), enabled: id.length > 0 })
}
export function useCreateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Parameters<CreateCampaignUseCase["execute"]>[0]) => unwrap(await container.resolve<CreateCampaignUseCase>(DI_TOKENS.CreateCampaign).execute(data)),
    onSuccess: () => { useToastStore.getState().addToast("Campaign created", "success"); qc.invalidateQueries({ queryKey: ["campaigns"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useUpdateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Parameters<UpdateCampaignUseCase["execute"]>[1] }) => unwrap(await container.resolve<UpdateCampaignUseCase>(DI_TOKENS.UpdateCampaign).execute(id, data)),
    onSuccess: () => { useToastStore.getState().addToast("Campaign updated", "success"); qc.invalidateQueries({ queryKey: ["campaigns"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useDeleteCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => unwrap(await container.resolve<DeleteCampaignUseCase>(DI_TOKENS.DeleteCampaign).execute(id)),
    onSuccess: () => { useToastStore.getState().addToast("Campaign deleted", "success"); qc.invalidateQueries({ queryKey: ["campaigns"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useCampaignMembersList(campaignId: string) {
  return useQuery({ queryKey: ["campaigns", "members", campaignId], queryFn: async () => unwrap(await container.resolve<ListCampaignMembersUseCase>(DI_TOKENS.ListCampaignMembers).execute(campaignId)), enabled: campaignId.length > 0 })
}
export function useAddCampaignMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Parameters<AddCampaignMemberUseCase["execute"]>[0]) => unwrap(await container.resolve<AddCampaignMemberUseCase>(DI_TOKENS.AddCampaignMember).execute(data)),
    onSuccess: () => { useToastStore.getState().addToast("Member added", "success"); qc.invalidateQueries({ queryKey: ["campaigns"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
