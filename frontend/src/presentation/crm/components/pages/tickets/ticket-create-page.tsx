"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/src/presentation/crm/components/ui/Button"
import { Input } from "@/src/presentation/crm/components/ui/Input"
import { Select } from "@/src/presentation/crm/components/ui/Select"
import { Card } from "@/src/presentation/crm/components/ui/Card"
import { PageHeader } from "@/src/presentation/crm/components/common/PageHeader"
import { useAuth } from "@/src/presentation/hooks/use-auth"
import { useCreateTicket } from "@src/application/crm/di/hooks"
import type { TicketCreateInput } from "@/src/domain/crm/support-tickets/ticket.entity"

export function CreateTicketPage() {
  const router = useRouter()
  const { tenantId } = useAuth()
  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState<TicketCreateInput["priority"]>("MEDIUM")
  const { mutate: createTicket, isPending } = useCreateTicket()

  const handleCreate = () => {
    if (!tenantId || !subject.trim() || !description.trim()) return
    createTicket(
      { tenantId, subject: subject.trim(), description: description.trim(), priority },
      { onSuccess: () => router.push("/support/tickets") },
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        title="Crear Ticket de Soporte Helpdesk"
        breadcrumb={[{ label: "Tickets", href: "/support/tickets" }, { label: "Nuevo Ticket" }]}
      />

      <Card className="p-6 space-y-4 bg-card border border-border">
        <div className="space-y-2">
          <label className="text-caption text-foreground font-medium" htmlFor="ticket-subject">Asunto del Ticket *</label>
          <Input id="ticket-subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Describe brevemente el problema" />
        </div>

        <div className="space-y-2">
          <label className="text-caption text-foreground font-medium" htmlFor="ticket-priority">Prioridad SLA</label>
          <Select id="ticket-priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option value="LOW">Baja (48h resolución)</option>
            <option value="MEDIUM">Media (24h resolución)</option>
            <option value="HIGH">Alta (8h resolución)</option>
            <option value="CRITICAL">Urgente / Crítica (2h SLA)</option>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-caption text-foreground font-medium" htmlFor="ticket-description">Descripción Detallada *</label>
          <textarea
            id="ticket-description"
            className="h-32 w-full rounded-md bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe el incidente o solicitud técnica..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <Button variant="ghost" onClick={() => router.back()}>Cancelar</Button>
          <Button onClick={handleCreate} disabled={!tenantId || !subject.trim() || !description.trim() || isPending} className="bg-cyan-600 hover:bg-cyan-500 text-white">
            {isPending ? "Creando..." : "Crear Ticket"}
          </Button>
        </div>
      </Card>
    </div>
  )
}
export default CreateTicketPage
