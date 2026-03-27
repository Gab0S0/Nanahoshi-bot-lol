import Redis from 'ioredis';
import { config } from '../../shared/config/index.js';
import { logger } from '../../shared/logger.js';
import { CacheError } from '../../shared/errors/index.js';

/**
 * Adapter de Redis para caché
 */
export class RedisAdapter {
  constructor(redisUrl = config.cache.redisUrl) {
    this.client = null;
    this.redisUrl = redisUrl;
    this.connected = false;
  }

  async connect() {
    if (!this.redisUrl) {
      logger.warn('Redis URL no configurada, usando cache en memoria');
      return false;
    }

    try {
      this.client = new Redis(this.redisUrl, {
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        lazyConnect: true,
      });

      await this.client.connect();
      this.connected = true;
      
      logger.info('Redis conectado');
      
      // Event handlers
      this.client.on('error', (err) => {
        logger.error('Redis error:', err.message);
      });

      this.client.on('close', () => {
        this.connected = false;
        logger.warn('Redis desconectado');
      });

      return true;
    } catch (error) {
      logger.warn(`No se pudo conectar a Redis: ${error.message}`);
      return false;
    }
  }

  async get(key) {
    if (!this.connected) return null;
    
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      throw new CacheError('get', key, error);
    }
  }

  async set(key, value, ttlSeconds = 3600) {
    if (!this.connected) return false;
    
    try {
      const serialized = JSON.stringify(value);
      
      if (ttlSeconds > 0) {
        await this.client.setex(key, ttlSeconds, serialized);
      } else {
        await this.client.set(key, serialized);
      }
      
      return true;
    } catch (error) {
      throw new CacheError('set', key, error);
    }
  }

  async del(key) {
    if (!this.connected) return 0;
    
    try {
      // Soporte para patrones
      if (key.includes('*')) {
        const keys = await this.client.keys(key);
        if (keys.length === 0) return 0;
        return this.client.del(...keys);
      }
      
      return this.client.del(key);
    } catch (error) {
      throw new CacheError('del', key, error);
    }
  }

  async exists(key) {
    if (!this.connected) return false;
    return (await this.client.exists(key)) === 1;
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
      this.connected = false;
    }
  }

  getStats() {
    return {
      type: 'redis',
      connected: this.connected,
    };
  }
}
