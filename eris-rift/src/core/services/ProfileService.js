import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl, getPlatformUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Perfil - Obtiene datos de un jugador
 * 
 * FLUJO ACTUAL (sin summonerId):
 * 1. account-v1: gameName#tagLine → { puuid, gameName, tagLine }
 * 2. summoner-v4: puuid → { summonerLevel, profileIconId }
 * 3. champion-mastery-v4: puuid → [{ championId, level, points }]
 * 
 * NOTA: league-v4 requiere summonerId que Riot ya no retorna en summoner-v4.
 * El rank NO está disponible hasta que Riot actualice su API.
 * 
 * Formato de entrada: "NombreJugador#TAG"
 */
export class ProfileService {
  constructor() {
    this.apiClient = new RiotApiClient();
    this.cache = new CacheManager();
    this.cacheInitialized = false;
  }

  async ensureCacheInitialized() {
    if (!this.cacheInitialized) {
      await this.cache.initialize();
      this.cacheInitialized = true;
    }
  }

  /**
   * Obtener perfil de un jugador
   */
  async getProfile(gameName, tagLine, region) {
    await this.ensureCacheInitialized();

    logger.info(`[ProfileService] Buscando: ${gameName}#${tagLine} en ${region}`);

    // ═══════════════════════════════════════════════════════════
    // PASO 1: account-v1 (Riot ID → PUUID)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 1/3] account-v1: Obteniendo PUUID...`);
    
    const account = await this.getAccount(gameName, tagLine, region);
    
    if (!account || !account.puuid) {
      logger.warn(`[PASO 1/3] FALLIDO - Cuenta no encontrada`);
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }
    
    logger.info(`[PASO 1/3] OK - PUUID: ${account.puuid.substring(0, 20)}...`);

    // ═══════════════════════════════════════════════════════════
    // PASO 2: summoner-v4 (PUUID → Nivel, Icono)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 2/3] summoner-v4: Obteniendo datos de invocador...`);
    
    const summoner = await this.getSummoner(account.puuid, region);
    
    if (!summoner) {
      logger.warn(`[PASO 2/3] FALLIDO - Summoner no encontrado`);
      throw new ErisError(
        `No se encontraron datos de invocador para ${gameName}#${tagLine} en ${region}.`,
        'SUMMONER_NOT_FOUND'
      );
    }
    
    logger.info(`[PASO 2/3] OK - Nivel: ${summoner.summonerLevel}, Icono: ${summoner.profileIconId}`);

    // ═══════════════════════════════════════════════════════════
    // PASO 3: champion-mastery-v4 (PUUID → Maestrías)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 3/3] champion-mastery-v4: Obteniendo maestrías...`);
    
    const masteries = await this.getMasteries(account.puuid, region);
    
    logger.info(`[PASO 3/3] OK - ${masteries.length} maestrías encontradas`);

    // ═══════════════════════════════════════════════════════════
    // Construir respuesta
    // ═══════════════════════════════════════════════════════════
    const version = await this.getLatestVersion();

    logger.info(`[ProfileService] Perfil obtenido para ${account.gameName}#${account.tagLine}`);

    return {
      gameName: account.gameName,
      tagLine: account.tagLine,
      puuid: account.puuid,
      region,
      summonerLevel: summoner.summonerLevel,
      profileIconId: summoner.profileIconId,
      profileIconUrl: `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`,
      // Rank NO disponible - Riot no retorna summonerId en summoner-v4
      ranks: {
        soloq: null,
        flex: null,
        unavailable: true,
        reason: 'Riot API no proporciona summonerId necesario para consultar rangos.'
      },
      topChampions: await this.formatMasteries(masteries, version),
      version
    };
  }

  /**
   * account-v1: Obtener cuenta por Riot ID
   */
  async getAccount(gameName, tagLine, region) {
    const cacheKey = `account:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[account-v1] Cache HIT`);
      return cached;
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
    
    logger.debug(`[account-v1] GET ${url}`);
    
    const data = await this.apiClient.request(url, 1);

    if (!data) {
      return null;
    }

    await this.cache.set(cacheKey, data, 86400); // 24h
    return data;
  }

  /**
   * summoner-v4: Obtener datos de invocador por PUUID
   * NOTA: Este endpoint ya no retorna 'id' (summonerId)
   */
  async getSummoner(puuid, region) {
    if (!puuid) return null;

    const cacheKey = `summoner:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[summoner-v4] Cache HIT`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/summoner/v4/summoners/by-puuid/${puuid}`;
    
    logger.debug(`[summoner-v4] GET ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      return null;
    }

    // Log campos recibidos para debug
    logger.debug(`[summoner-v4] Campos: ${Object.keys(data).join(', ')}`);

    await this.cache.set(cacheKey, data, 3600); // 1h
    return data;
  }

  /**
   * champion-mastery-v4: Obtener maestrías por PUUID
   */
  async getMasteries(puuid, region) {
    if (!puuid) return [];

    const cacheKey = `masteries:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[champion-mastery-v4] Cache HIT`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=3`;
    
    logger.debug(`[champion-mastery-v4] GET ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      return [];
    }

    await this.cache.set(cacheKey, data, 3600); // 1h
    return data;
  }

  /**
   * Obtener versión de Data Dragon
   */
  async getLatestVersion() {
    const cacheKey = 'ddragon:version';
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      const versions = await response.json();
      const latest = versions[0];
      
      await this.cache.set(cacheKey, latest, 1800); // 30min
      return latest;
    } catch (error) {
      logger.warn('[DataDragon] Error obteniendo versión, usando default');
      return '14.24.1';
    }
  }

  /**
   * Obtener mapa de campeones
   */
  async getChampionsData(version) {
    const cacheKey = `champions:${version}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${version}/data/es_MX/champion.json`;
      const response = await fetch(url);
      const data = await response.json();
      
      const champMap = {};
      for (const [name, champ] of Object.entries(data.data)) {
        champMap[champ.key] = name;
      }
      
      await this.cache.set(cacheKey, champMap, 86400 * 7); // 7 días
      return champMap;
    } catch (error) {
      logger.warn('[DataDragon] Error obteniendo campeones');
      return {};
    }
  }

  /**
   * Formatear maestrías con nombres de campeones
   */
  async formatMasteries(masteries, version) {
    if (!Array.isArray(masteries) || masteries.length === 0) {
      return [];
    }

    const champData = await this.getChampionsData(version);
    
    return masteries.map(m => ({
      championId: m.championId,
      championName: champData[m.championId] || `Champion ${m.championId}`,
      level: m.championLevel,
      points: m.championPoints
    }));
  }
}
