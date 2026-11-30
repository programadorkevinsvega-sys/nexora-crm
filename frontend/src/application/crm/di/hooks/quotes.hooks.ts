"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { container } from "../container"
import { DI_TOKENS } from "../tokens"
import { useToastStore } from "@/src/presentation/components/toast"
import { unwrap } from "./unwrap"
import type { ListQuotesUseCase } from "../../quotes/queries/list-quotes.use-case"
import type { GetQuoteUseCase } from "../../quotes/queries/get-quote.use-case"
import type { CreateQuoteUseCase } from "../../quotes/use-cases/create-quote.use-case"
import type { AcceptQuoteUseCase } from "../../quotes/use-cases/accept-quote.use-case"
import type { RejectQuoteUseCase } from "../../quotes/use-cases/reject-quote.use-case"
import type { DeleteQuoteUseCase } from "../../quotes/use-cases/delete-quote.use-case"
import type { SendQuoteUseCase } from "../../quotes/use-cases/send-quote.use-case"

export function useQuotesList(params?: Parameters<ListQuotesUseCase["execute"]>[0]) {
  return useQuery({ queryKey: ["quotes", "list", params], queryFn: async () => unwrap(await container.resolve<ListQuotesUseCase>(DI_TOKENS.ListQuotes).execute(params)) })
}
export function useQuote(id: string) {
  return useQuery({ queryKey: ["quotes", id], queryFn: async () => unwrap(await container.resolve<GetQuoteUseCase>(DI_TOKENS.GetQuote).execute(id)), enabled: id.length > 0 })
}
export function useCreateQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Parameters<CreateQuoteUseCase["execute"]>[0]) => unwrap(await container.resolve<CreateQuoteUseCase>(DI_TOKENS.CreateQuote).execute(data)),
    onSuccess: () => { useToastStore.getState().addToast("Quote created", "success"); qc.invalidateQueries({ queryKey: ["quotes"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useAcceptQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: Parameters<AcceptQuoteUseCase["execute"]>[0]) => unwrap(await container.resolve<AcceptQuoteUseCase>(DI_TOKENS.AcceptQuote).execute(id)),
    onSuccess: () => { useToastStore.getState().addToast("Quote accepted", "success"); qc.invalidateQueries({ queryKey: ["quotes"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useRejectQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: Parameters<RejectQuoteUseCase["execute"]>[0]) => unwrap(await container.resolve<RejectQuoteUseCase>(DI_TOKENS.RejectQuote).execute(id)),
    onSuccess: () => { useToastStore.getState().addToast("Quote rejected", "success"); qc.invalidateQueries({ queryKey: ["quotes"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useDeleteQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => unwrap(await container.resolve<DeleteQuoteUseCase>(DI_TOKENS.DeleteQuote).execute(id)),
    onSuccess: () => { useToastStore.getState().addToast("Quote deleted", "success"); qc.invalidateQueries({ queryKey: ["quotes"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
export function useSendQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => unwrap(await container.resolve<SendQuoteUseCase>(DI_TOKENS.SendQuote).execute(id)),
    onSuccess: () => { useToastStore.getState().addToast("Quote sent", "success"); qc.invalidateQueries({ queryKey: ["quotes"] }) },
    onError: (error: unknown) => useToastStore.getState().addToast(error instanceof Error ? error.message : "Failed", "error"),
  })
}
