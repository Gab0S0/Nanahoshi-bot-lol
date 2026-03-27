import { logger } from '../../shared/logger.js';

/**
 * Adapter de caché en memoria (fallback cuando Redis no está disponible)
 */
export class MemoryAdapter {
  constructor() {
    this.store = new Map();
    this.ttls = new Map();
    
    // Limpiar expirados cada minuto
    setInterval(() => this.cleanup(), 60000);
    
    logger.info('MemoryAdapter inicializado (fallback cache)');
  }

  async get(key) {
    // Verificar si expiró
    const expiry = this.ttls.get(key);
    if (expiry && Date.now() > expiry) {
      this.store.delete(key);
      this.ttls.delete(key);
      return null;
    }
    
    const value = this.store.get(key);
    return value ? JSON.parse(value) : null;
  }

  async set(key, value, ttlSeconds = 3600) {
    this.store.set(key, JSON.stringify(value));
    
    if (ttlSeconds > 0) {
      this.ttls.set(key, Date.now() + (ttlSeconds * 1000));
    }
    
    return true;
  }

  async del(key) {
    // Soporte para patrones con wildcard
    if (key.includes('*')) {
      const pattern = new RegExp('^' + key.replace(/\*/g, '.*') + '$');
      let deleted = 0;
      
      for (const k of this.store.keys()) {
        if (pattern.test(k)) {
          this.store.delete(k);
          this.ttls.delete(k);
          deleted++;
        }
      }
      
      return deleted;
    }
    
    this.store.delete(key);
    this.ttls.delete(key);
    return 1;
  }

  async exists(key) {
    return this.store.has(key) && (!this.ttls.has(key) || Date.now() <= this.ttls.get(key));
  }

  cleanup() {
    const now = Date.now();
    for (const [key, expiry] of this.ttls.entries()) {
      if (now > expiry) {
        this.store.delete(key);
        this.ttls.delete(key);
      }
    }
  }

  getStats() {
    return {
      type: 'memory',
      keys: this.store.size,
      memoryUsage: process.memoryUsage().heapUsed,
    };
  }
}
