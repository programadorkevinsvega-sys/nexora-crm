import { api, qs } from "../../api/api-client"
import type {
  LifeEvent as LifeEventDto, CreateLifeEvent,
  Gift as GiftDto, CreateGift,
  Debt as DebtDto, CreateDebt,
  Reminder as ReminderDto, CreateReminder,
  Pet as PetDto, AddPet,
} from "@crm/contracts"
import { LifeEventSchema, GiftSchema, DebtSchema, ReminderSchema, PetSchema } from "@crm/contracts"
import type { ZodType } from "zod"
import type { PaginatedResult } from "@/src/domain/crm/common/results/paginated-result"
import type { Pagination } from "@/src/domain/crm/common/value-objects/Pagination"
import { LifeEvent as DomainLifeEvent, type LifeEventCreateInput } from "@/src/domain/crm/personal-crm/life-event.entity"
import { Gift as DomainGift, type GiftCreateInput } from "@/src/domain/crm/personal-crm/gift.entity"
import { Debt as DomainDebt, type DebtCreateInput } from "@/src/domain/crm/personal-crm/debt.entity"
import { Reminder as DomainReminder, type ReminderCreateInput } from "@/src/domain/crm/personal-crm/reminder.entity"
import { Pet as DomainPet, type PetCreateInput } from "@/src/domain/crm/personal-crm/pet.entity"

export type { LifeEventDto as LifeEvent, CreateLifeEvent, GiftDto as Gift, CreateGift, DebtDto as Debt, CreateDebt, ReminderDto as Reminder, CreateReminder, PetDto as Pet, AddPet }
export type GiftIdea = GiftDto
export type RelationshipReminder = ReminderDto

function parseList<T>(response: unknown, schema: ZodType<T>): { data: T[] } {
  const rows = Array.isArray(response)
    ? response
    : typeof response === 'object' && response !== null && 'data' in response && Array.isArray(response.data)
      ? response.data
      : []
  return { data: schema.array().parse(rows) }
}

function toDomainLifeEvent(dto: LifeEventDto): DomainLifeEvent {
  return DomainLifeEvent.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    eventType: dto.eventType,
    name: dto.name,
    description: dto.description,
    happenedAt: dto.happenedAt,
    isYearlyRecurring: dto.isYearlyRecurring ?? false,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainGift(dto: GiftDto): DomainGift {
  return DomainGift.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    direction: dto.direction,
    name: dto.name,
    description: dto.description,
    url: dto.url,
    estimatedValue: dto.estimatedValue ?? null,
    status: dto.status ?? "IDEA",
    dateGivenOrReceived: dto.dateGivenOrReceived,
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
    dueDate: dto.dueDate,
  }, dto.id, dto.createdAt, dto.updatedAt)
}

function toDomainReminder(dto: ReminderDto): DomainReminder {
  return DomainReminder.create({
    tenantId: dto.tenantId,
    contactId: dto.contactId,
    title: dto.title,
    description: dto.description,
    frequencyType: dto.frequencyType ?? "DAILY",
    frequencyInterval: dto.frequencyInterval ?? null,
    nextDueDate: dto.nextDueDate,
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
  }, dto.id, dto.createdAt, dto.updatedAt)
}

export class ApiPersonalCrmRepository {
  static async listLifeEvents(params?: { contactId?: string } | string): Promise<{ data: LifeEventDto[] }> {
    const contactId = typeof params === 'string' ? params : params?.contactId
    const url = `/api/personal-crm/life-events${qs({ contactId })}`
    const res: unknown = await api.get<unknown>(url)
    return parseList(res, LifeEventSchema)
  }

  static async createLifeEvent(dto: CreateLifeEvent): Promise<LifeEventDto> {
    return api.post<LifeEventDto>('/api/personal-crm/life-events', dto)
  }

  static async listGifts(params?: { contactId?: string } | string): Promise<{ data: GiftDto[] }> {
    const contactId = typeof params === 'string' ? params : params?.contactId
    const url = `/api/personal-crm/gifts${qs({ contactId })}`
    const res: unknown = await api.get<unknown>(url)
    return parseList(res, GiftSchema)
  }

  static async createGift(dto: CreateGift): Promise<GiftDto> {
    return api.post<GiftDto>('/api/personal-crm/gifts', dto)
  }

  static async listDebts(params?: { contactId?: string } | string): Promise<{ data: DebtDto[] }> {
    const contactId = typeof params === 'string' ? params : params?.contactId
    const url = `/api/personal-crm/debts${qs({ contactId })}`
    const res: unknown = await api.get<unknown>(url)
    return parseList(res, DebtSchema)
  }

  static async createDebt(dto: CreateDebt): Promise<DebtDto> {
    return api.post<DebtDto>('/api/personal-crm/debts', dto)
  }

  static async settleDebt(id: string): Promise<void> {
    await api.put<{ id: string }>(`/api/personal-crm/debts/${id}/settle`, {})
  }

  static async listReminders(params?: { contactId?: string } | string): Promise<{ data: ReminderDto[] }> {
    const contactId = typeof params === 'string' ? params : params?.contactId
    const url = `/api/personal-crm/reminders${qs({ contactId })}`
    const res: unknown = await api.get<unknown>(url)
    return parseList(res, ReminderSchema)
  }

  static async createReminder(dto: CreateReminder): Promise<ReminderDto> {
    return api.post<ReminderDto>('/api/personal-crm/reminders', dto)
  }

  static async toggleReminder(id: string): Promise<void> {
    await api.put<{ id: string }>(`/api/personal-crm/reminders/${id}/toggle`, {})
  }

  static async listPets(params?: { contactId?: string } | string): Promise<{ data: PetDto[] }> {
    const contactId = typeof params === 'string' ? params : params?.contactId
    const url = `/api/personal-crm/pets${qs({ contactId })}`
    const res: unknown = await api.get<unknown>(url)
    return parseList(res, PetSchema)
  }

  static async addPet(dto: AddPet): Promise<PetDto> {
    return api.post<PetDto>('/api/personal-crm/pets', dto)
  }
}

export const ApiLifeEventRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainLifeEvent>> {
    const response = await ApiPersonalCrmRepository.listLifeEvents(contactId)
    return { data: response.data.map(toDomainLifeEvent), nextCursor: null }
  },
  async create(data: LifeEventCreateInput): Promise<DomainLifeEvent> {
    const dto = await ApiPersonalCrmRepository.createLifeEvent(data)
    return toDomainLifeEvent(dto)
  },
}

export const ApiGiftRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainGift>> {
    const response = await ApiPersonalCrmRepository.listGifts(contactId)
    return { data: response.data.map(toDomainGift), nextCursor: null }
  },
  async create(data: GiftCreateInput): Promise<DomainGift> {
    const dto = await ApiPersonalCrmRepository.createGift(data)
    return toDomainGift(dto)
  },
}

export const ApiDebtRepository = {
  async listByContactId(contactId: string, _pagination?: Pagination): Promise<PaginatedResult<DomainDebt>> {
    const response = await ApiPersonalCrmRepository.listDebts(contactId)
    return { data: response.data.map(toDomainDebt), nextCursor: null }
  },
  async create(data: DebtCreateInput): Promise<DomainDebt> {
    const dto = await ApiPersonalCrmRepository.createDebt(data)
    return toDomainDebt(dto)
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
    const dto = await ApiPersonalCrmRepository.createReminder(data)
    return toDomainReminder(dto)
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
    const dto = await ApiPersonalCrmRepository.addPet(data)
    return toDomainPet(dto)
  },
}
