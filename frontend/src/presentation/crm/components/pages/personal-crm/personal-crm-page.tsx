"use client"

import { useCallback, useEffect, useState } from "react"
import { Cake, Gift, Clock, Plus, Calendar, Sparkles, CheckCircle2, RefreshCw, Eye } from "lucide-react"
import { Button } from "@/src/presentation/crm/components/ui/Button"
import { Card } from "@/src/presentation/crm/components/ui/Card"
import { Badge } from "@/src/presentation/crm/components/ui/Badge"
import { Modal } from "@/src/presentation/crm/components/ui/Modal"
import { Skeleton } from "@/src/presentation/crm/components/ui/Skeleton"
import { useAuth } from "@/src/presentation/hooks/use-auth"
import { useContactsList } from "@src/application/crm/di/hooks"
import {
  ApiPersonalCrmRepository,
  type LifeEvent,
  type GiftIdea,
  type RelationshipReminder,
} from "@/src/infrastructure/crm/repositories/personal-crm/api-personal-crm.repository"

type PersonalCrmItem = LifeEvent | GiftIdea | RelationshipReminder

function getItemTitle(item: PersonalCrmItem): string {
  return "name" in item ? item.name : item.title
}

function getItemDescription(item: PersonalCrmItem): string | null {
  return item.description
}

function getItemDate(item: PersonalCrmItem): string | null {
  if ("happenedAt" in item) return item.happenedAt
  if ("nextDueDate" in item) return item.nextDueDate
  return null
}

function formatItemDate(item: PersonalCrmItem): string | null {
  const date = getItemDate(item)
  return date ? new Date(date).toLocaleDateString() : null
}

function getItemValue(item: PersonalCrmItem): number | null {
  return "estimatedValue" in item ? item.estimatedValue ?? null : null
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "No se pudo completar la operación."
}

export function PersonalCrmPage() {
  const { tenantId } = useAuth()
  const contactsQuery = useContactsList({})
  const contacts = contactsQuery.data?.data ?? []

  const [selectedContactId, setSelectedContactId] = useState("")
  const [activeTab, setActiveTab] = useState<"EVENTS" | "GIFTS" | "REMINDERS">("EVENTS")
  const [events, setEvents] = useState<LifeEvent[]>([])
  const [gifts, setGifts] = useState<GiftIdea[]>([])
  const [reminders, setReminders] = useState<RelationshipReminder[]>([])
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [viewItem, setViewItem] = useState<{ type: string; data: PersonalCrmItem } | null>(null)
  const [formName, setFormName] = useState("")
  const [formDesc, setFormDesc] = useState("")
  const [formDate, setFormDate] = useState("")
  const [formValue, setFormValue] = useState("")
  const [formEventType, setFormEventType] = useState("BIRTHDAY")
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    if (!selectedContactId) {
      setEvents([])
      setGifts([])
      setReminders([])
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setErrorMessage(null)
      const [eventResponse, giftResponse, reminderResponse] = await Promise.all([
        ApiPersonalCrmRepository.listLifeEvents({ contactId: selectedContactId }),
        ApiPersonalCrmRepository.listGifts({ contactId: selectedContactId }),
        ApiPersonalCrmRepository.listReminders({ contactId: selectedContactId }),
      ])
      setEvents(eventResponse.data)
      setGifts(giftResponse.data)
      setReminders(reminderResponse.data)
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [selectedContactId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleToggleReminder = async (id: string) => {
    try {
      await ApiPersonalCrmRepository.toggleReminder(id)
      setReminders((previous) => previous.map((reminder) => (
        reminder.id === id ? { ...reminder, isActive: !(reminder.isActive ?? true) } : reminder
      )))
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error))
    }
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!tenantId || !selectedContactId || !formName.trim()) return
    setSaving(true)
    setErrorMessage(null)
    try {
      if (activeTab === "EVENTS") {
        await ApiPersonalCrmRepository.createLifeEvent({
          tenantId,
          contactId: selectedContactId,
          name: formName.trim(),
          eventType: formEventType,
          happenedAt: formDate ? new Date(formDate).toISOString() : null,
          description: formDesc.trim() || null,
          isYearlyRecurring: false,
        })
      } else if (activeTab === "GIFTS") {
        await ApiPersonalCrmRepository.createGift({
          tenantId,
          contactId: selectedContactId,
          name: formName.trim(),
          direction: "GIVEN",
          description: formDesc.trim() || null,
          estimatedValue: formValue ? Number(formValue) : null,
          status: "IDEA",
          dateGivenOrReceived: formDate || null,
        })
      } else {
        await ApiPersonalCrmRepository.createReminder({
          tenantId,
          contactId: selectedContactId,
          title: formName.trim(),
          description: formDesc.trim() || null,
          frequencyType: "MONTHLY",
          frequencyInterval: 1,
          nextDueDate: formDate ? new Date(formDate).toISOString() : null,
          isActive: true,
        })
      }
      setShowCreateModal(false)
      setFormName("")
      setFormDesc("")
      setFormDate("")
      setFormValue("")
      await loadData()
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (contactsQuery.isLoading) return <Skeleton className="h-64" />

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" /> CRM Personal y Vínculo Humano
          </h1>
          <p className="text-xs text-muted-foreground">Momentos clave, aniversarios, ideas de obsequios y cadencias de contacto.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading || !selectedContactId} className="gap-1 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Actualizar
          </Button>
          <Button size="sm" onClick={() => setShowCreateModal(true)} disabled={!tenantId || !selectedContactId} className="gap-1 text-xs">
            <Plus className="h-3.5 w-3.5" /> Nuevo Registro
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="personal-crm-contact" className="text-xs font-semibold text-foreground">Contacto</label>
        <select id="personal-crm-contact" value={selectedContactId} onChange={(event) => setSelectedContactId(event.target.value)} className="w-full max-w-lg rounded-lg border border-input bg-background p-2 text-sm">
          <option value="">Selecciona un contacto</option>
          {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.firstName} {contact.lastName ?? ""}</option>)}
        </select>
      </div>

      {errorMessage && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-500">{errorMessage}</p>}
      {!selectedContactId && <p className="text-sm text-muted-foreground">Selecciona un contacto para consultar o crear sus eventos, regalos y recordatorios.</p>}

      <div className="flex gap-2 border-b border-border pb-2">
        <button onClick={() => setActiveTab("EVENTS")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${activeTab === "EVENTS" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}>
          <Cake className="h-3.5 w-3.5" /> Eventos ({events.length})
        </button>
        <button onClick={() => setActiveTab("GIFTS")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${activeTab === "GIFTS" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}>
          <Gift className="h-3.5 w-3.5" /> Regalos ({gifts.length})
        </button>
        <button onClick={() => setActiveTab("REMINDERS")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${activeTab === "REMINDERS" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}>
          <Clock className="h-3.5 w-3.5" /> Recordatorios ({reminders.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
      ) : activeTab === "EVENTS" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((item) => (
            <Card key={item.id} className="p-4 border shadow-sm space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between"><Badge variant="secondary" className="text-[10px]">{item.eventType}</Badge><span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono"><Calendar className="h-3 w-3" /> {item.happenedAt ? new Date(item.happenedAt).toLocaleDateString() : "Sin fecha"}</span></div>
                <h3 className="font-bold text-sm text-foreground">{item.name}</h3>
                {item.description && <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>}
              </div>
              <div className="flex justify-end pt-2 border-t"><Button variant="ghost" size="sm" onClick={() => setViewItem({ type: "Evento de Vida", data: item })} className="h-7 text-xs gap-1"><Eye className="h-3 w-3" /> Ver Detalle</Button></div>
            </Card>
          ))}
        </div>
      ) : activeTab === "GIFTS" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {gifts.map((item) => (
            <Card key={item.id} className="p-4 border shadow-sm space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between"><Badge variant="outline" className="text-[10px] text-amber-600 border-amber-500/30">{item.status ?? "IDEA"}</Badge>{item.estimatedValue != null && <span className="font-bold font-mono text-xs text-emerald-600">${item.estimatedValue}</span>}</div>
                <h3 className="font-bold text-sm text-foreground">{item.name}</h3>
                {item.description && <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>}
              </div>
              <div className="flex justify-end pt-2 border-t"><Button variant="ghost" size="sm" onClick={() => setViewItem({ type: "Idea de Regalo", data: item })} className="h-7 text-xs gap-1"><Eye className="h-3 w-3" /> Ver Detalle</Button></div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {reminders.map((item) => (
            <Card key={item.id} className={`p-3.5 border flex items-center justify-between transition-colors ${!item.isActive ? "bg-muted/10 opacity-70" : "bg-card"}`}>
              <div className="flex items-center gap-3">
                <button onClick={() => void handleToggleReminder(item.id)} className={`h-5 w-5 rounded border flex items-center justify-center ${!item.isActive ? "bg-emerald-500 text-white border-emerald-500" : "border-input hover:border-primary"}`}>
                  {!item.isActive && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
                <div>
                  <p className={`text-xs font-semibold ${!item.isActive ? "line-through text-muted-foreground" : "text-foreground"}`}>{item.title}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">Vence: {item.nextDueDate ? new Date(item.nextDueDate).toLocaleDateString() : item.frequencyType ?? "Sin frecuencia"}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setViewItem({ type: "Recordatorio", data: item })} className="h-7 text-xs gap-1"><Eye className="h-3 w-3" /> Detalle</Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title={`Nuevo Registro — ${activeTab === "EVENTS" ? "Evento de Vida" : activeTab === "GIFTS" ? "Idea de Regalo" : "Recordatorio"}`}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5"><label className="text-xs font-semibold">Nombre / Título *</label><input required value={formName} onChange={(event) => setFormName(event.target.value)} placeholder="Ej. Cumpleaños, Aniversario, Regalo Premium" className="w-full rounded-lg border border-input bg-background p-2 text-xs" /></div>
          {activeTab === "EVENTS" && <div className="space-y-1.5"><label className="text-xs font-semibold">Tipo de Evento</label><select value={formEventType} onChange={(event) => setFormEventType(event.target.value)} className="w-full rounded-lg border border-input bg-background p-2 text-xs"><option value="BIRTHDAY">Cumpleaños</option><option value="ANNIVERSARY">Aniversario Laboral / Comercial</option><option value="MILESTONE">Hito Clave</option></select></div>}
          {activeTab === "GIFTS" && <div className="space-y-1.5"><label className="text-xs font-semibold">Valor Estimado ($)</label><input type="number" value={formValue} onChange={(event) => setFormValue(event.target.value)} placeholder="0.00" className="w-full rounded-lg border border-input bg-background p-2 text-xs" /></div>}
          {activeTab !== "GIFTS" && <div className="space-y-1.5"><label className="text-xs font-semibold">Fecha</label><input type="date" value={formDate} onChange={(event) => setFormDate(event.target.value)} className="w-full rounded-lg border border-input bg-background p-2 text-xs" /></div>}
          <div className="space-y-1.5"><label className="text-xs font-semibold">Descripción / Notas</label><textarea rows={3} value={formDesc} onChange={(event) => setFormDesc(event.target.value)} placeholder="Detalles adicionales..." className="w-full rounded-lg border border-input bg-background p-2 text-xs" /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="ghost" type="button" onClick={() => setShowCreateModal(false)}>Cancelar</Button><Button type="submit" disabled={saving || !tenantId || !selectedContactId || !formName.trim()}>{saving ? "Guardando..." : "Crear Registro"}</Button></div>
        </form>
      </Modal>

      <Modal open={!!viewItem} onClose={() => setViewItem(null)} title={viewItem?.type || "Detalle"}>
        {viewItem && (
          <div className="space-y-3">
            <div className="p-3 bg-muted/40 rounded-lg space-y-2 text-xs">
              <p className="font-bold text-sm text-foreground">{getItemTitle(viewItem.data)}</p>
              {getItemDescription(viewItem.data) && <p className="text-muted-foreground whitespace-pre-wrap">{getItemDescription(viewItem.data)}</p>}
              {formatItemDate(viewItem.data) && <p className="font-mono text-muted-foreground">Fecha: {formatItemDate(viewItem.data)}</p>}
              {getItemValue(viewItem.data) !== null && <p className="font-mono text-emerald-600 font-bold">Valor: ${getItemValue(viewItem.data)}</p>}
            </div>
            <div className="flex justify-end pt-2"><Button onClick={() => setViewItem(null)}>Cerrar</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}
export default PersonalCrmPage
