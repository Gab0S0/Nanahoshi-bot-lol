import { RedisAdapter } from './RedisAdapter.js';
import { MemoryAdapter } from './MemoryAdapter.js';
import { logger } from '../../shared/logger.js';

/**
 * Manager de caché que orquesta Redis y Memory fallback
 */
export class CacheManager {
  constructor() {
    this.redis = new RedisAdapter();
    this.memory = new MemoryAdapter();
    this.useRedis = false;
  }

  async initialize() {
    this.useRedis = await this.redis.connect();
    
    if (this.useRedis) {
      logger.info('Cache: usando Redis');
    } else {
      logger.info('Cache: usando memoria (fallback)');
    }
  }

  get adapter() {
    return this.useRedis ? this.redis : this.memory;
  }

  async get(key) {
    return this.adapter.get(key);
  }

  async set(key, value, ttlSeconds = 3600) {
    return this.adapter.set(key, value, ttlSeconds);
  }

  async del(key) {
    return this.adapter.del(key);
  }

  async exists(key) {
    return this.adapter.exists(key);
  }

  /**
   * Cache-aside pattern: obtener de caché o ejecutar función
   */
  async getOrSet(key, fetchFn, ttlSeconds = 3600) {
    // Intentar obtener de caché
    const cached = await this.get(key);
    if (cached !== null) {
      return cached;
    }

    // Ejecutar función y cachear resultado
    const value = await fetchFn();
    if (value !== null && value !== undefined) {
      await this.set(key, value, ttlSeconds);
    }

    return value;
  }

  getStats() {
    return this.adapter.getStats();
  }

  async shutdown() {
    if (this.useRedis) {
      await this.redis.disconnect();
    }
  }
}
