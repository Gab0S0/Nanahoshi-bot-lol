import { DataDragonClient } from './DataDragonClient.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio para detectar y cachear el parche actual
 */
export class PatchService {
  constructor(dataDragonClient = new DataDragonClient(), cacheManager = null) {
    this.dataDragon = dataDragonClient;
    this.cache = cacheManager;
    this.checkInterval = 30 * 60 * 1000; // 30 minutos
    this.intervalId = null;
  }

  /**
   * Obtener parche actual
   */
  async getCurrentPatch() {
    // Intentar obtener de caché
    if (this.cache) {
      const cached = await this.cache.get('patch:current');
      if (cached) return cached;
    }

    // Obtener de Data Dragon
    const version = await this.dataDragon.getCurrentVersion();

    // Guardar en caché
    if (this.cache) {
      await this.cache.set('patch:current', version, 1800); // 30 min TTL
    }

    return version;
  }

  /**
   * Iniciar watcher de parches
   */
  startWatcher() {
    logger.info('Iniciando patch watcher...');
    
    this.intervalId = setInterval(async () => {
      try {
        const newVersion = await this.dataDragon.getCurrentVersion();
        const currentVersion = this.cache 
          ? await this.cache.get('patch:current')
          : this.dataDragon.currentVersion;

        if (newVersion !== currentVersion) {
          await this.onPatchUpdate(newVersion, currentVersion);
        }
      } catch (error) {
        logger.error('Error checking patch:', error);
      }
    }, this.checkInterval);
  }

  /**
   * Detener watcher
   */
  stopWatcher() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Callback cuando hay nuevo parche
   */
  async onPatchUpdate(newPatch, oldPatch) {
    logger.info(`¡Nuevo parche detectado! ${oldPatch} → ${newPatch}`);

    // Invalidar caches dependientes del parche
    if (this.cache) {
      await this.cache.del('champions:*');
      await this.cache.del('items:*');
      await this.cache.set('patch:current', newPatch, 1800);
    }

    // Actualizar versión en cliente
    this.dataDragon.currentVersion = newPatch;
  }
}
