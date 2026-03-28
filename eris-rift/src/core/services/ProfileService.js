import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl, getPlatformUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Perfil - Obtiene datos completos de un jugador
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
   * Obtener perfil completo de un jugador
   */
  async getProfile(gameName, tagLine, region) {
    await this.ensureCacheInitialized();

    // 1. Obtener PUUID (con caché de 24h)
    const account = await this.getAccount(gameName, tagLine, region);
    if (!account) {
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }

    // 2. Obtener datos de summoner (con caché de 1h)
    const summoner = await this.getSummoner(account.puuid, region);

    // 3. Obtener rangos (con caché de 10min)
    const ranks = await this.getRanks(summoner.id, region);

    // 4. Obtener maestrías (con caché de 1h)
    const masteries = await this.getMasteries(account.puuid, region);

    // 5. Obtener versión de Data Dragon para URLs
    const version = await this.getLatestVersion();

    return {
      gameName: account.gameName,
      tagLine: account.tagLine,
      puuid: account.puuid,
      region,
      summonerLevel: summoner.summonerLevel,
      profileIconId: summoner.profileIconId,
      profileIconUrl: `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`,
      ranks: this.formatRanks(ranks),
      topChampions: await this.formatMasteries(masteries, version),
      version
    };
  }

  /**
   * Obtener cuenta por Riot ID
   */
  async getAccount(gameName, tagLine, region) {
    const cacheKey = `account:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
    
    // Intentar caché
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return cached;
    }

    // Llamar API
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
    
    logger.debug(`Buscando cuenta: ${gameName}#${tagLine}`);
    const data = await this.apiClient.request(url, 1);

    if (!data) {
      return null;
    }

    // Guardar en caché (24h)
    await this.cache.set(cacheKey, data, 86400);
    
    return data;
  }

  /**
   * Obtener summoner por PUUID
   */
  async getSummoner(puuid, region) {
    const cacheKey = `summoner:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/summoner/v4/summoners/by-puuid/${puuid}`;
    
    const data = await this.apiClient.request(url);

    if (data) {
      // Guardar en caché (1h)
      await this.cache.set(cacheKey, data, 3600);
    }

    return data;
  }

  /**
   * Obtener rangos por Summoner ID
   */
  async getRanks(summonerId, region) {
    const cacheKey = `ranks:${summonerId}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/league/v4/entries/by-summoner/${summonerId}`;
    
    const data = await this.apiClient.request(url);

    if (data) {
      // Guardar en caché (10min)
      await this.cache.set(cacheKey, data, 600);
    }

    return data || [];
  }

  /**
   * Obtener maestrías por PUUID
   */
  async getMasteries(puuid, region) {
    const cacheKey = `masteries:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=3`;
    
    const data = await this.apiClient.request(url);

    if (data) {
      // Guardar en caché (1h)
      await this.cache.set(cacheKey, data, 3600);
    }

    return data || [];
  }

  /**
   * Obtener versión más reciente de Data Dragon
   */
  async getLatestVersion() {
    const cacheKey = 'ddragon:version';
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      const versions = await response.json();
      const latest = versions[0];
      
      // Guardar en caché (30min)
      await this.cache.set(cacheKey, latest, 1800);
      
      return latest;
    } catch (error) {
      logger.warn('Error obteniendo versión de Data Dragon, usando default');
      return '14.24.1';
    }
  }

  /**
   * Obtener datos de campeones de Data Dragon
   */
  async getChampionsData(version) {
    const cacheKey = `champions:${version}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${version}/data/es_MX/champion.json`;
      const response = await fetch(url);
      const data = await response.json();
      
      // Crear mapa de ID → nombre
      const champMap = {};
      for (const [name, champ] of Object.entries(data.data)) {
        champMap[champ.key] = name;
      }
      
      // Guardar en caché (infinito hasta nuevo parche)
      await this.cache.set(cacheKey, champMap, 86400 * 7);
      
      return champMap;
    } catch (error) {
      logger.warn('Error obteniendo datos de campeones');
      return {};
    }
  }

  /**
   * Formatear rangos para respuesta
   */
  formatRanks(ranks) {
    const result = {
      soloq: null,
      flex: null
    };

    for (const entry of ranks) {
      const formatted = {
        tier: entry.tier,
        rank: entry.rank,
        lp: entry.leaguePoints,
        wins: entry.wins,
        losses: entry.losses,
        winrate: ((entry.wins / (entry.wins + entry.losses)) * 100).toFixed(1),
        hotStreak: entry.hotStreak,
        veteran: entry.veteran
      };

      if (entry.queueType === 'RANKED_SOLO_5x5') {
        result.soloq = formatted;
      } else if (entry.queueType === 'RANKED_FLEX_SR') {
        result.flex = formatted;
      }
    }

    return result;
  }

  /**
   * Formatear maestrías con nombres de campeones
   */
  async formatMasteries(masteries, version) {
    const champData = await this.getChampionsData(version);
    
    return masteries.map(m => ({
      championId: m.championId,
      championName: champData[m.championId] || `Champion ${m.championId}`,
      level: m.championLevel,
      points: m.championPoints
    }));
  }
}
