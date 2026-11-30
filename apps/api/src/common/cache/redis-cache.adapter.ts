import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'
import { randomUUID } from 'node:crypto'
import type { ICachePort } from '@crm/shared'

export interface RedisClient {
  get(key: string): Promise<string | null>
  setex(key: string, seconds: number, value: string): Promise<string>
  set(key: string, value: string, ...args: Array<string | number>): Promise<string | null>
  del(...keys: string[]): Promise<number>
  scan(cursor: string, ...args: Array<string | number>): Promise<[string, string[]]>
  quit(): Promise<string>
  eval(script: string, numberOfKeys: number, ...args: string[]): Promise<number>
  on(event: 'ready', listener: () => void): unknown
}

@Injectable()
export class RedisCacheAdapter implements ICachePort, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheAdapter.name)
  private readonly redis: RedisClient
  private redisReady: boolean
  private readonly lockTokens = new Map<string, string>()

  constructor(redisClient?: RedisClient) {
    if (redisClient) {
      this.redis = redisClient
      this.redisReady = true
      return
    }

    const client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    })
    this.redis = {
      get: (key) => client.get(key),
      setex: (key, seconds, value) => client.setex(key, seconds, value),
      set: async (key, value, ...args) => {
        const result: unknown = await client.call('SET', key, value, ...args.map(String))
        if (result === 'OK' || result === null) return result
        throw new TypeError('Redis SET returned an unexpected response')
      },
      del: (...keys) => client.del(...keys),
      scan: async (cursor, ...args) => {
        const result: unknown = await client.call('SCAN', cursor, ...args.map(String))
        if (!Array.isArray(result) || typeof result[0] !== 'string' || !Array.isArray(result[1]) || !result[1].every((key): key is string => typeof key === 'string')) {
          throw new TypeError('Redis SCAN returned an invalid response')
        }
        return [result[0], result[1]]
      },
      quit: () => client.quit(),
      eval: async (script, numberOfKeys, ...args) => {
        const result: unknown = await client.call('EVAL', script, String(numberOfKeys), ...args)
        if (typeof result !== 'number') throw new TypeError('Redis lock release script returned a non-numeric result')
        return result
      },
      on: (event, listener) => client.on(event, listener),
    }
    this.redisReady = false
    this.redis.on('ready', () => {
      this.redisReady = true
      this.logger.log('Redis cache connected')
    })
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

  async deletePattern(resource: string): Promise<void> {
    await this.deleteByPattern(`crm:${resource}:*`)
  }

  async acquireLock(resource: string, ttlMilliseconds: number): Promise<boolean> {
    if (!this.redisReady) return false
    if (!Number.isInteger(ttlMilliseconds) || ttlMilliseconds <= 0) {
      throw new RangeError('Lock TTL must be a positive integer')
    }
    const key = `lock:${resource}`
    const token = randomUUID()
    try {
      const result = await this.redis.set(key, token, 'PX', ttlMilliseconds, 'NX')
      if (result !== 'OK') return false
      this.lockTokens.set(key, token)
      return true
    } catch (error) {
      this.logger.error(`Redis lock acquisition failed for key ${key}`, error instanceof Error ? error.stack : undefined)
      return false
    }
  }

  async releaseLock(resource: string): Promise<void> {
    const key = `lock:${resource}`
    const token = this.lockTokens.get(key)
    if (!token || !this.redisReady) return
    const releaseScript = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end"
    try {
      await this.redis.eval(releaseScript, 1, key, token)
    } finally {
      this.lockTokens.delete(key)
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
