"use client"

import { useMutation } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/src/presentation/crm/components/ui/Button"
import { Modal } from "@/src/presentation/crm/components/ui/Modal"
import { FormInput, FormSelect } from "@/src/presentation/crm/components/ui/FormField"
import { useAuth } from "@/src/presentation/hooks/use-auth"
import { ApiDealRepository } from "@/src/infrastructure/crm/repositories/deals/api-deal.repository"
import type { PipelineStage } from "@/src/infrastructure/crm/repositories/pipelines/api-pipeline.repository"

const dealSchema = z.object({
  name: z.string().min(1, "El nombre de la oportunidad es requerido").max(300),
  stageId: z.string().min(1, "La etapa es requerida"),
  amount: z.coerce.number().min(0).default(0),
  expectedCloseDate: z.string().optional().or(z.literal("")),
})

type DealFormData = z.infer<typeof dealSchema>

export interface CreateDealModalProps {
  pipelineId: string
  stages: PipelineStage[]
  onClose: () => void
  onSuccess: () => void
}

export function CreateDealModal({ pipelineId, stages, onClose, onSuccess }: CreateDealModalProps) {
  const { tenantId } = useAuth()
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof dealSchema>, unknown, DealFormData>({
    resolver: zodResolver(dealSchema),
    defaultValues: { stageId: stages[0]?.id ?? "", amount: 0 },
  })

  const mutation = useMutation({
    mutationFn: (data: DealFormData) => {
      if (!tenantId) throw new Error("No se pudo identificar el tenant de la sesión.")
      return ApiDealRepository.create({
        tenantId,
        pipelineId,
        stageId: data.stageId,
        name: data.name,
        value: data.amount,
        closeDate: data.expectedCloseDate || null,
      })
    },
    onSuccess,
  })

  return (
    <Modal open onClose={onClose} title="Crear Oportunidad">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        <FormInput label="Título de la Oportunidad *" registration={register("name")} error={errors.name} required placeholder="ej. Contrato SaaS Anual 2026" />
        <FormSelect label="Etapa del Pipeline *" registration={register("stageId")} error={errors.stageId} required>
          {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name} ({stage.probabilityPercent}%)</option>)}
        </FormSelect>
        <FormInput label="Monto Estimado" type="number" registration={register("amount")} error={errors.amount} placeholder="50000" />
        <FormInput label="Fecha Estimada de Cierre" type="date" registration={register("expectedCloseDate")} error={errors.expectedCloseDate} />
        <div className="flex justify-end gap-3 pt-3 border-t border-muted/30">
          <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending || !tenantId}>
            {mutation.isPending ? "Guardando..." : "Crear Oportunidad"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
