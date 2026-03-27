import { RiotApiClient, RiotAccountAdapter, RiotSummonerAdapter, RiotLeagueAdapter, RiotMatchAdapter } from './integrations/riot/index.js';
import { DataDragonClient, PatchService } from './integrations/datadragon/index.js';
import { CacheManager } from './integrations/cache/index.js';
import { mongoClient, MongoPlayerRepository, MongoMatchRepository } from './integrations/persistence/index.js';
import { logger } from './shared/logger.js';

/**
 * Container de Dependency Injection
 * Inicializa y provee todas las dependencias del sistema
 */
class Container {
  constructor() {
    this.instances = new Map();
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    logger.info('Inicializando container de dependencias...');

    // Cache Manager
    const cacheManager = new CacheManager();
    await cacheManager.initialize();
    this.instances.set('cacheManager', cacheManager);

    // MongoDB (opcional)
    const mongoConnected = await mongoClient.connect();
    this.instances.set('mongoConnected', mongoConnected);

    if (mongoConnected) {
      this.instances.set('playerRepository', new MongoPlayerRepository());
      this.instances.set('matchRepository', new MongoMatchRepository());
    }

    // Riot API Client (compartido)
    const riotApiClient = new RiotApiClient();
    this.instances.set('riotApiClient', riotApiClient);

    // Riot Adapters
    this.instances.set('accountAdapter', new RiotAccountAdapter(riotApiClient));
    this.instances.set('summonerAdapter', new RiotSummonerAdapter(riotApiClient));
    this.instances.set('leagueAdapter', new RiotLeagueAdapter(riotApiClient));
    this.instances.set('matchAdapter', new RiotMatchAdapter(riotApiClient));

    // Data Dragon
    const dataDragonClient = new DataDragonClient();
    this.instances.set('dataDragonClient', dataDragonClient);

    // Patch Service
    const patchService = new PatchService(dataDragonClient, cacheManager);
    this.instances.set('patchService', patchService);

    this.initialized = true;
    logger.info('Container inicializado');
  }

  get(name) {
    if (!this.initialized) {
      throw new Error('Container no inicializado. Llamar a initialize() primero.');
    }
    return this.instances.get(name);
  }

  async shutdown() {
    logger.info('Cerrando conexiones...');

    const cacheManager = this.instances.get('cacheManager');
    if (cacheManager) {
      await cacheManager.shutdown();
    }

    if (this.instances.get('mongoConnected')) {
      await mongoClient.disconnect();
    }

    const patchService = this.instances.get('patchService');
    if (patchService) {
      patchService.stopWatcher();
    }
  }
}

// Singleton
export const container = new Container();
