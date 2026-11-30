import { File } from '../domain/entities/file.entity'
import { files as filesTable } from '@crm/database'

function parseMetadata(value: unknown): Record<string, unknown> | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Persisted file metadata must be an object')
  return Object.fromEntries(Object.entries(value))
}

export class FileMapper {
  static toDomain(r: typeof filesTable.$inferSelect): File {
    return new File(r.id, r.tenantId, r.originalName, r.mimeType, r.sizeBytes,
      r.storageKey, r.bucket, r.uploadedByUserId, r.entityType, r.entityId,
      parseMetadata(r.metadataJson), r.checksumSha256, r.isPublic ?? false, r.createdAt, r.updatedAt, r.deletedAt)
  }
  static toResponse(f: File) {
    return { id: f.id, tenantId: f.tenantId, originalName: f.originalName,
      mimeType: f.mimeType, sizeBytes: f.sizeBytes, storageKey: f.storageKey,
      bucket: f.bucket, uploadedByUserId: f.uploadedByUserId, entityType: f.entityType,
      entityId: f.entityId, metadata: f.metadataJson, checksumSha256: f.checksumSha256,
      isPublic: f.isPublic, createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(), deletedAt: f.deletedAt?.toISOString() ?? null }
  }
}
