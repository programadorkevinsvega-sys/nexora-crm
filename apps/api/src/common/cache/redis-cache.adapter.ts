import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'

export interface RedisClient {
  get(key: string): Promise<string | null>
  setex(key: string, seconds: number, value: string): Promise<string>
  set(key: string, value: string, ...args: Array<string | number>): Promise<string | null>
  del(...keys: string[]): Promise<number>
  scan(cursor: string, ...args: Array<string | number>): Promise<[string, string[]]>
  quit(): Promise<string>
  on(event: 'ready', listener: () => void): unknown
}

@Injectable()
export class RedisCacheAdapter implements OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheAdapter.name)
  private readonly redis: RedisClient
  private redisReady: boolean

  constructor(redisClient?: RedisClient) {
    this.redis = redisClient ?? new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    })
    this.redisReady = redisClient !== undefined
    if (!redisClient) {
      this.redis.on('ready', () => {
        this.redisReady = true
        this.logger.log('Redis cache connected')
      })
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.redisReady) return null
    try {
      const value = await this.redis.get(key)
      return value ? JSON.parse(value) as T : null
    } catch (error) {
      this.logger.error(`Redis GET failed for key ${key}`, error instanceof Error ? error.stack : undefined)
      return null
    }
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    if (!this.redisReady) return
    try {
      await this.redis.setex(key, ttlSeconds, JSON.stringify(value))
    } catch (error) {
      this.logger.error(`Redis SET failed for key ${key}`, error instanceof Error ? error.stack : undefined)
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.redisReady) return
    try {
      await this.redis.del(key)
    } catch (error) {
      this.logger.error(`Redis DEL failed for key ${key}`, error instanceof Error ? error.stack : undefined)
    }
  }

  async deleteByPattern(pattern: string): Promise<void> {
    if (!this.redisReady) return
    try {
      let cursor = '0'
      do {
        const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100)
        cursor = nextCursor
        if (keys.length > 0) await this.redis.del(...keys)
      } while (cursor !== '0')
    } catch (error) {
      this.logger.error(`Redis SCAN/DEL failed for pattern ${pattern}`, error instanceof Error ? error.stack : undefined)
    }
  }

  async getOrSet<T>(key: string, factory: () => Promise<T>, ttlSeconds = 300): Promise<T> {
    const cached = await this.get<T>(key)
    if (cached !== null) return cached
    const value = await factory()
    await this.set(key, value, ttlSeconds)
    return value
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit()
  }
}
