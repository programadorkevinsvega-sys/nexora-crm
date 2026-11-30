import { Controller } from '@nestjs/common'
import { GrpcMethod } from '@nestjs/microservices'
import { ListCommentsUseCase } from '../../application/use-cases/list-comments.use-case'
import { ReplyCommentUseCase } from '../../application/use-cases/reply-comment.use-case'
import { InsertCommentUseCase } from '../../application/use-cases/insert-comment.use-case'
import { UpdateCommentBotUseCase } from '../../application/use-cases/update-comment-bot.use-case'
import { ListRulesUseCase } from '../../application/use-cases/list-rules.use-case'
import { SaveRuleUseCase } from '../../application/use-cases/save-rule.use-case'
import { DeleteRuleUseCase } from '../../application/use-cases/delete-rule.use-case'
import { GetEnabledRulesForPlatformUseCase } from '../../application/use-cases/get-enabled-rules-for-platform.use-case'
import { AutoCreateContactUseCase } from '../../application/use-cases/auto-create-contact.use-case'
import type { InsertCommentInput } from '../../application/use-cases/insert-comment.use-case'
import type { SaveRuleInput } from '../../application/use-cases/save-rule.use-case'
import { SocialComment } from '../../domain/entities/social-comment.entity'
import { SocialAutoResponderRule } from '../../domain/entities/social-rule.entity'
import { BadRequestException } from '@nestjs/common'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  if (typeof value !== 'string' || value.length === 0) throw new BadRequestException(`${key} is required`)
  return value
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') throw new BadRequestException(`${key} must be a string`)
  return value
}

function parseInsertCommentInput(value: unknown): InsertCommentInput {
  if (!isRecord(value)) throw new BadRequestException('Comment payload must be an object')
  const repliedAtValue = value.repliedAt
  const repliedAt = repliedAtValue === undefined || repliedAtValue === null ? undefined : new Date(String(repliedAtValue))
  if (repliedAt && Number.isNaN(repliedAt.getTime())) throw new BadRequestException('repliedAt must be a valid date')
  return {
    tenantId: requiredString(value, 'tenantId'),
    platform: requiredString(value, 'platform'),
    postType: requiredString(value, 'postType'),
    postId: requiredString(value, 'postId'),
    postTitle: optionalString(value, 'postTitle'),
    authorId: requiredString(value, 'authorId'),
    authorName: requiredString(value, 'authorName'),
    authorAvatarUrl: optionalString(value, 'authorAvatarUrl'),
    commentId: requiredString(value, 'commentId'),
    parentCommentId: optionalString(value, 'parentCommentId'),
    message: requiredString(value, 'message'),
    sentiment: optionalString(value, 'sentiment'),
    status: optionalString(value, 'status'),
    replyMessage: optionalString(value, 'replyMessage'),
    repliedAt,
    repliedBy: optionalString(value, 'repliedBy'),
  }
}

function parseSaveRuleInput(value: unknown): SaveRuleInput {
  if (!isRecord(value)) throw new BadRequestException('Rule payload must be an object')
  const stringArray = (key: string): string[] | undefined => {
    const item = value[key]
    if (item === undefined) return undefined
    if (!Array.isArray(item) || !item.every((entry): entry is string => typeof entry === 'string')) {
      throw new BadRequestException(`${key} must be an array of strings`)
    }
    return item
  }
  const optionalBoolean = (key: string): boolean | undefined => {
    const item = value[key]
    if (item === undefined) return undefined
    if (typeof item !== 'boolean') throw new BadRequestException(`${key} must be a boolean`)
    return item
  }
  return {
    id: optionalString(value, 'id'),
    tenantId: requiredString(value, 'tenantId'),
    name: requiredString(value, 'name'),
    platform: optionalString(value, 'platform'),
    triggerKeywords: stringArray('triggerKeywords'),
    responseMode: optionalString(value, 'responseMode'),
    staticReplies: stringArray('staticReplies'),
    aiPrompt: optionalString(value, 'aiPrompt'),
    sendPrivateDm: optionalBoolean('sendPrivateDm'),
    autoCreateLead: optionalBoolean('autoCreateLead'),
    pipelineId: optionalString(value, 'pipelineId'),
    stageId: optionalString(value, 'stageId'),
    isEnabled: optionalBoolean('isEnabled'),
  }
}

@Controller()
export class SocialInboxGrpcController {
  constructor(
    private readonly listCommentsUseCase: ListCommentsUseCase,
    private readonly replyCommentUseCase: ReplyCommentUseCase,
    private readonly insertCommentUseCase: InsertCommentUseCase,
    private readonly updateCommentBotUseCase: UpdateCommentBotUseCase,
    private readonly listRulesUseCase: ListRulesUseCase,
    private readonly saveRuleUseCase: SaveRuleUseCase,
    private readonly deleteRuleUseCase: DeleteRuleUseCase,
    private readonly getEnabledRulesForPlatformUseCase: GetEnabledRulesForPlatformUseCase,
    private readonly autoCreateContactUseCase: AutoCreateContactUseCase,
  ) {}

  @GrpcMethod('SocialInboxService', 'ListComments')
  async listComments(data: { tenantId: string; platform?: string; status?: string }) {
    const comments = await this.listCommentsUseCase.execute(data.tenantId, data.platform, data.status)
    return { jsonItems: comments.map(c => JSON.stringify(this.mapComment(c))) }
  }

  @GrpcMethod('SocialInboxService', 'ReplyComment')
  async replyComment(data: { tenantId: string; commentId: string; replyMessage: string; repliedBy: string }) {
    const comment = await this.replyCommentUseCase.execute(data.tenantId, data.commentId, data.replyMessage, data.repliedBy)
    return { json: JSON.stringify(this.mapComment(comment)) }
  }

  @GrpcMethod('SocialInboxService', 'InsertComment')
  async insertComment(data: { jsonInput: string }) {
    const input: unknown = JSON.parse(data.jsonInput)
    const comment = await this.insertCommentUseCase.execute(parseInsertCommentInput(input))
    return { json: JSON.stringify(this.mapComment(comment)) }
  }

  @GrpcMethod('SocialInboxService', 'UpdateCommentBot')
  async updateCommentBot(data: { tenantId: string; commentId: string; replyMessage: string; repliedBy: string; repliedAt: string }) {
    const comment = await this.updateCommentBotUseCase.execute(
      data.tenantId, data.commentId, data.replyMessage, data.repliedBy, new Date(data.repliedAt)
    )
    return { json: JSON.stringify(this.mapComment(comment)) }
  }

  @GrpcMethod('SocialInboxService', 'ListRules')
  async listRules(data: { tenantId: string }) {
    const rules = await this.listRulesUseCase.execute(data.tenantId)
    return { jsonItems: rules.map(r => JSON.stringify(this.mapRule(r))) }
  }

  @GrpcMethod('SocialInboxService', 'SaveRule')
  async saveRule(data: { jsonInput: string }) {
    const input: unknown = JSON.parse(data.jsonInput)
    const rule = await this.saveRuleUseCase.execute(parseSaveRuleInput(input))
    return { json: JSON.stringify(this.mapRule(rule)) }
  }

  @GrpcMethod('SocialInboxService', 'DeleteRule')
  async deleteRule(data: { tenantId: string; id: string }) {
    await this.deleteRuleUseCase.execute(data.tenantId, data.id)
    return {}
  }

  @GrpcMethod('SocialInboxService', 'GetEnabledRulesForPlatform')
  async getEnabledRulesForPlatform(data: { tenantId: string; platform: string }) {
    const rules = await this.getEnabledRulesForPlatformUseCase.execute(data.tenantId, data.platform)
    return { jsonItems: rules.map(r => JSON.stringify(this.mapRule(r))) }
  }

  @GrpcMethod('SocialInboxService', 'AutoCreateContact')
  async autoCreateContact(data: { tenantId: string; authorName: string; platform: string }) {
    await this.autoCreateContactUseCase.execute(data.tenantId, data.authorName, data.platform)
    return {}
  }

  private mapComment(c: SocialComment) {
    return {
      ...c,
      repliedAt: c.repliedAt?.toISOString(),
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }
  }

  private mapRule(r: SocialAutoResponderRule) {
    return {
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }
  }
}
