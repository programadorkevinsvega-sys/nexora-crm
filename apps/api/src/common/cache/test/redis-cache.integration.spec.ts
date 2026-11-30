import { RedisCacheAdapter, type RedisClient } from '../redis-cache.adapter'

describe('Redis Cache Adapter & Distributed Locking Integration', () => {
  let cacheAdapter: RedisCacheAdapter
  let mockRedisClient: jest.Mocked<RedisClient>

  beforeEach(() => {
    mockRedisClient = {
      get: jest.fn<ReturnType<RedisClient['get']>, Parameters<RedisClient['get']>>(),
      setex: jest.fn<ReturnType<RedisClient['setex']>, Parameters<RedisClient['setex']>>().mockResolvedValue('OK'),
      set: jest.fn<ReturnType<RedisClient['set']>, Parameters<RedisClient['set']>>().mockResolvedValue('OK'),
      del: jest.fn<ReturnType<RedisClient['del']>, Parameters<RedisClient['del']>>().mockResolvedValue(1),
      scan: jest.fn<ReturnType<RedisClient['scan']>, Parameters<RedisClient['scan']>>().mockResolvedValue(['0', ['crm:contacts:123', 'crm:contacts:456']]),
      quit: jest.fn<ReturnType<RedisClient['quit']>, Parameters<RedisClient['quit']>>().mockResolvedValue('OK'),
      eval: jest.fn<ReturnType<RedisClient['eval']>, Parameters<RedisClient['eval']>>().mockResolvedValue(1),
      on: jest.fn<ReturnType<RedisClient['on']>, Parameters<RedisClient['on']>>(),
    }
    cacheAdapter = new RedisCacheAdapter(mockRedisClient)
  })

  it('should get cached JSON payload on cache hit', async () => {
    mockRedisClient.get.mockResolvedValue(JSON.stringify({ id: 'c-1', name: 'Acme' }))

    const result = await cacheAdapter.get<{ id: string; name: string }>('crm:company:c-1')

    expect(result).toEqual({ id: 'c-1', name: 'Acme' })
    expect(mockRedisClient.get).toHaveBeenCalledWith('crm:company:c-1')
  })

  it('should execute factory function on cache miss and cache result', async () => {
    mockRedisClient.get.mockResolvedValue(null)
    const factory = jest.fn().mockResolvedValue({ id: 'fresh-1' })

    const result = await cacheAdapter.getOrSet('crm:test:fresh', factory, 600)

    expect(result).toEqual({ id: 'fresh-1' })
    expect(factory).toHaveBeenCalledTimes(1)
    expect(mockRedisClient.setex).toHaveBeenCalledWith('crm:test:fresh', 600, JSON.stringify({ id: 'fresh-1' }))
  })

  it('should acquire distributed lock with NX and PX TTL', async () => {
    const acquired = await cacheAdapter.acquireLock('order:checkout:100', 3000)

    expect(acquired).toBe(true)
    expect(mockRedisClient.set).toHaveBeenCalledWith('lock:order:checkout:100', expect.any(String), 'PX', 3000, 'NX')
  })

  it('should reject second concurrent lock acquisition', async () => {
    mockRedisClient.set.mockResolvedValueOnce('OK').mockResolvedValueOnce(null)

    expect(await cacheAdapter.acquireLock('order:checkout:100', 3000)).toBe(true)
    expect(await cacheAdapter.acquireLock('order:checkout:100', 3000)).toBe(false)
  })

  it('should release only the lock token owned by this adapter', async () => {
    await cacheAdapter.acquireLock('order:checkout:100', 3000)
    await cacheAdapter.releaseLock('order:checkout:100')

    expect(mockRedisClient.eval).toHaveBeenCalledWith(
      expect.stringContaining("redis.call('get'"),
      1,
      'lock:order:checkout:100',
      expect.any(String),
    )
  })

  it('should invalidate cache keys matching pattern via SCAN', async () => {
    await cacheAdapter.deletePattern('contacts')

    expect(mockRedisClient.scan).toHaveBeenCalledWith('0', 'MATCH', 'crm:contacts:*', 'COUNT', 100)
    expect(mockRedisClient.del).toHaveBeenCalledWith('crm:contacts:123', 'crm:contacts:456')
  })
})
