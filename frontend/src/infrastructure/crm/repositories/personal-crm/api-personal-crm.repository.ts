import { api, qs } from "../../api/api-client"
import type { z, ZodType } from "zod"
import {
  LifeEventSchema, GiftSchema, DebtSchema, ReminderSchema, PetSchema,
  type CreateLifeEvent, type CreateGift, type CreateDebt, type CreateReminder, type AddPet,
  type LifeEvent as LifeEventContract, type Gift as GiftContract, type Debt as DebtContract, type Reminder as ReminderContract,
} from "@crm/contracts"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { LifeEvent as DomainLifeEvent, type LifeEventCreateInput } from "@/src/domain/crm/personal-crm/life-event.entity"
import { Gift as DomainGift, type GiftCreateInput } from "@/src/domain/crm/personal-crm/gift.entity"
import { Debt as DomainDebt, type DebtCreateInput } from "@/src/domain/crm/personal-crm/debt.entity"
import { Reminder as DomainReminder, type ReminderCreateInput } from "@/src/domain/crm/personal-crm/reminder.entity"
import { Pet as DomainPet, type PetCreateInput } from "@/src/domain/crm/personal-crm/pet.entity"

type LifeEventDto = LifeEventContract
type GiftDto = GiftContract
type DebtDto = DebtContract
type ReminderDto = ReminderContract
type PetDto = z.output<typeof PetSchema>

export type { LifeEventDto as LifeEvent, GiftDto as Gift, DebtDto as Debt, ReminderDto as Reminder, PetDto as Pet }
export type GiftIdea = GiftDto
export type RelationshipReminder = ReminderDto

function parseList<T>(response: unknown, schema: ZodType<T>): T[] {
  const rows = Array.isArray(response)
    ? response
    : typeof response === "object" && response !== null && "data" in response && Array.isArray(response.data)
      ? response.data
      : []
  return schema.array().parse(rows)
}

function normalizeLifeEvent(value: ReturnType<typeof LifeEventSchema.parse>): LifeEventDto {
  return { ...value, isYearlyRecurring: value.isYearlyRecurring ?? false }
}

function normalizeGift(value: ReturnType<typeof GiftSchema.parse>): GiftDto {
  return { ...value, status: value.status ?? "IDEA", estimatedValue: value.estimatedValue ?? 0 }
}

function normalizeDebt(value: ReturnType<typeof DebtSchema.parse>): DebtDto {
  return { ...value, status: value.status ?? "UNPAID" }
}

function normalizeReminder(value: ReturnType<typeof ReminderSchema.parse>): ReminderDto {
  return {
    ...value,
    isActive: value.isActive ?? true,
    frequencyType: value.frequencyType ?? "DAILY",
    frequencyInterval: value.frequencyInterval ?? 1,
  }
}

function toDomainLifeEvent(dto: LifeEventDto): DomainLifeEvent {
  return DomainLifeEvent.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    eventType: dto.eventType,
    name: dto.name,
    description: dto.description ?? null,
    happenedAt: dto.happenedAt ?? null,
    isYearlyRecurring: dto.isYearlyRecurring ?? false,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainGift(dto: GiftDto): DomainGift {
  return DomainGift.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    direction: dto.direction,
    name: dto.name,
    description: dto.description ?? null,
    url: dto.url ?? null,
    estimatedValue: dto.estimatedValue ?? null,
    status: dto.status ?? "IDEA",
    dateGivenOrReceived: dto.dateGivenOrReceived ?? null,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainDebt(dto: DebtDto): DomainDebt {
  return DomainDebt.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    direction: dto.direction,
    amount: dto.amount,
    reason: dto.reason,
    status: dto.status ?? "UNPAID",
    dueDate: dto.dueDate ?? null,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainReminder(dto: ReminderDto): DomainReminder {
  return DomainReminder.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    title: dto.title,
    description: dto.description ?? null,
    frequencyType: dto.frequencyType ?? "DAILY",
    frequencyInterval: dto.frequencyInterval ?? null,
    nextDueDate: dto.nextDueDate ?? null,
    isActive: dto.isActive ?? true,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainPet(dto: PetDto): DomainPet {
  return DomainPet.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    petCategory: dto.petCategory,
    name: dto.name,
    breed: dto.breed ?? null,
  }, dto.id, dto.createdAt, dto.createdAt)
}

export class ApiPersonalCrmRepository {
  static async listLifeEvents(params?: { contactId?: string } | string): Promise<{ data: LifeEventDto[] }> {
    const contactId = typeof params === "string" ? params : params?.contactId
    const response: unknown = await api.get<unknown>(`/api/personal-crm/life-events${qs({ contactId })}`)
    return { data: parseList(response, LifeEventSchema).map(normalizeLifeEvent) }
  }

  static async createLifeEvent(data: LifeEventCreateInput): Promise<LifeEventDto> {
    const response: unknown = await api.post<unknown>("/api/personal-crm/life-events", {
      contactId: data.contactId,
      eventType: data.eventType,
      name: data.name,
      description: data.description ?? undefined,
      happenedAt: data.happenedAt ?? undefined,
      isYearlyRecurring: data.isYearlyRecurring,
    })
    return normalizeLifeEvent(LifeEventSchema.parse(response))
  }

  static async listGifts(params?: { contactId?: string } | string): Promise<{ data: GiftDto[] }> {
    const contactId = typeof params === "string" ? params : params?.contactId
    const response: unknown = await api.get<unknown>(`/api/personal-crm/gifts${qs({ contactId })}`)
    return { data: parseList(response, GiftSchema).map(normalizeGift) }
  }

  static async createGift(data: GiftCreateInput): Promise<GiftDto> {
    const response: unknown = await api.post<unknown>("/api/personal-crm/gifts", {
      contactId: data.contactId,
      direction: data.direction,
      name: data.name,
      description: data.description ?? undefined,
      url: data.url ?? undefined,
      estimatedValue: data.estimatedValue ?? undefined,
      status: data.status,
      dateGivenOrReceived: data.dateGivenOrReceived ?? undefined,
    })
    return normalizeGift(GiftSchema.parse(response))
  }

  static async listDebts(params?: { contactId?: string } | string): Promise<{ data: DebtDto[] }> {
    const contactId = typeof params === "string" ? params : params?.contactId
    const response: unknown = await api.get<unknown>(`/api/personal-crm/debts${qs({ contactId })}`)
    return { data: parseList(response, DebtSchema).map(normalizeDebt) }
  }

  static async createDebt(data: DebtCreateInput): Promise<DebtDto> {
    const response: unknown = await api.post<unknown>("/api/personal-crm/debts", {
      contactId: data.contactId,
      direction: data.direction,
      amount: data.amount,
      reason: data.reason,
      status: data.status,
      dueDate: data.dueDate ?? undefined,
    })
    return normalizeDebt(DebtSchema.parse(response))
  }

  static async settleDebt(id: string): Promise<void> {
    await api.put<{ id: string }>(`/api/personal-crm/debts/${id}/settle`, {})
  }

  static async listReminders(params?: { contactId?: string } | string): Promise<{ data: ReminderDto[] }> {
    const contactId = typeof params === "string" ? params : params?.contactId
    const response: unknown = await api.get<unknown>(`/api/personal-crm/reminders${qs({ contactId })}`)
    return { data: parseList(response, ReminderSchema).map(normalizeReminder) }
  }

  static async createReminder(data: ReminderCreateInput): Promise<ReminderDto> {
    const response: unknown = await api.post<unknown>("/api/personal-crm/reminders", {
      contactId: data.contactId,
      title: data.title,
      description: data.description ?? undefined,
      frequencyType: data.frequencyType,
      frequencyInterval: data.frequencyInterval ?? undefined,
      nextDueDate: data.nextDueDate ?? undefined,
      isActive: data.isActive,
    })
    return normalizeReminder(ReminderSchema.parse(response))
  }

  static async toggleReminder(id: string): Promise<void> {
    await api.put<{ id: string }>(`/api/personal-crm/reminders/${id}/toggle`, {})
  }

  static async listPets(params?: { contactId?: string } | string): Promise<{ data: PetDto[] }> {
    const contactId = typeof params === "string" ? params : params?.contactId
    const response: unknown = await api.get<unknown>(`/api/personal-crm/pets${qs({ contactId })}`)
    return { data: parseList(response, PetSchema) }
  }

  static async addPet(data: PetCreateInput): Promise<PetDto> {
    const response: unknown = await api.post<unknown>("/api/personal-crm/pets", {
      contactId: data.contactId,
      petCategory: data.petCategory,
      name: data.name,
      breed: data.breed ?? undefined,
    } satisfies AddPet)
    return PetSchema.parse(response)
  }
}

export const ApiLifeEventRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainLifeEvent>> {
    const response = await ApiPersonalCrmRepository.listLifeEvents(contactId)
    return { data: response.data.map(toDomainLifeEvent), nextCursor: null }
  },
  async create(data: LifeEventCreateInput): Promise<DomainLifeEvent> {
    return toDomainLifeEvent(await ApiPersonalCrmRepository.createLifeEvent(data))
  },
}

export const ApiGiftRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainGift>> {
    const response = await ApiPersonalCrmRepository.listGifts(contactId)
    return { data: response.data.map(toDomainGift), nextCursor: null }
  },
  async create(data: GiftCreateInput): Promise<DomainGift> {
    return toDomainGift(await ApiPersonalCrmRepository.createGift(data))
  },
}

export const ApiDebtRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainDebt>> {
    const response = await ApiPersonalCrmRepository.listDebts(contactId)
    return { data: response.data.map(toDomainDebt), nextCursor: null }
  },
  async create(data: DebtCreateInput): Promise<DomainDebt> {
    return toDomainDebt(await ApiPersonalCrmRepository.createDebt(data))
  },
  async settle(id: string): Promise<void> {
    await ApiPersonalCrmRepository.settleDebt(id)
  },
}

export const ApiReminderRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainReminder>> {
    const response = await ApiPersonalCrmRepository.listReminders(contactId)
    return { data: response.data.map(toDomainReminder), nextCursor: null }
  },
  async create(data: ReminderCreateInput): Promise<DomainReminder> {
    return toDomainReminder(await ApiPersonalCrmRepository.createReminder(data))
  },
  async toggle(id: string): Promise<void> {
    await ApiPersonalCrmRepository.toggleReminder(id)
  },
}

export const ApiPetRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainPet>> {
    const response = await ApiPersonalCrmRepository.listPets(contactId)
    return { data: response.data.map(toDomainPet), nextCursor: null }
  },
  async create(data: PetCreateInput): Promise<DomainPet> {
    return toDomainPet(await ApiPersonalCrmRepository.addPet(data))
  },
}
