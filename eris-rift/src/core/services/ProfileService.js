import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl, getPlatformUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Perfil - Obtiene datos de un jugador
 * 
 * FLUJO:
 * 1. account-v1: gameName#tagLine -> { puuid }
 * 2. summoner-v4: puuid -> { summonerLevel, profileIconId, id? }
 * 3. league-v4: summonerId -> [{ tier, rank, lp, wins, losses }] (si id disponible)
 * 4. champion-mastery-v4: puuid -> [{ championId, level, points }]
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

    // PASO 1: account-v1 (Riot ID -> PUUID)
    const account = await this.getAccount(gameName, tagLine, region);
    if (!account || !account.puuid) {
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }
    logger.info(`[ProfileService] PUUID obtenido`);

    // PASO 2: summoner-v4 (PUUID -> Nivel, Icono, ID?)
    const summoner = await this.getSummoner(account.puuid, region);
    if (!summoner) {
      throw new ErisError(
        `No se encontraron datos de invocador para ${gameName}#${tagLine} en ${region}.`,
        'SUMMONER_NOT_FOUND'
      );
    }
    logger.info(`[ProfileService] Summoner: nivel ${summoner.summonerLevel}, id: ${summoner.id ? 'presente' : 'ausente'}`);

    // PASO 3: league-v4 (summonerId -> Ranks) - solo si tenemos id
    let ranks = { soloq: null, flex: null, unavailable: true };
    if (summoner.id) {
      ranks = await this.getRanks(summoner.id, region);
      logger.info(`[ProfileService] Ranks: soloq=${ranks.soloq ? ranks.soloq.tier : 'none'}, flex=${ranks.flex ? ranks.flex.tier : 'none'}`);
    } else {
      logger.warn(`[ProfileService] summoner-v4 no devolvio id, rank no disponible`);
    }

    // PASO 4: champion-mastery-v4 (PUUID -> Maestrias)
    const masteries = await this.getMasteries(account.puuid, region);

    const version = await this.getLatestVersion();

    return {
      gameName: account.gameName,
      tagLine: account.tagLine,
      puuid: account.puuid,
      region,
      summonerLevel: summoner.summonerLevel,
      profileIconId: summoner.profileIconId,
      profileIconUrl: `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`,
      ranks,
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
    if (cached) return cached;

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;

    const data = await this.apiClient.request(url, 1);
    if (!data) return null;

    await this.cache.set(cacheKey, data, 86400);
    return data;
  }

  /**
   * summoner-v4: Obtener datos de invocador por PUUID
   */
  async getSummoner(puuid, region) {
    if (!puuid) return null;

    const cacheKey = `summoner:${puuid}`;

    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/summoner/v4/summoners/by-puuid/${puuid}`;

    const data = await this.apiClient.request(url);
    if (!data) return null;

    logger.info(`[summoner-v4] Campos recibidos: ${Object.keys(data).join(', ')}`);

    await this.cache.set(cacheKey, data, 3600);
    return data;
  }

  /**
   * league-v4: Obtener ranks por summonerId
   */
  async getRanks(summonerId, region) {
    const cacheKey = `ranks:${summonerId}`;

    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/league/v4/entries/by-summoner/${summonerId}`;

    let entries;
    try {
      entries = await this.apiClient.request(url);
    } catch (error) {
      logger.warn(`[league-v4] Error obteniendo ranks: ${error.message}`);
      return { soloq: null, flex: null, unavailable: true };
    }

    if (!entries || !Array.isArray(entries)) {
      return { soloq: null, flex: null, unavailable: false };
    }

    const soloqEntry = entries.find(e => e.queueType === 'RANKED_SOLO_5x5');
    const flexEntry = entries.find(e => e.queueType === 'RANKED_FLEX_SR');

    const formatEntry = (entry) => {
      if (!entry) return null;
      const wins = entry.wins || 0;
      const losses = entry.losses || 0;
      const total = wins + losses;
      return {
        tier: entry.tier,
        rank: entry.rank,
        lp: entry.leaguePoints || 0,
        wins,
        losses,
        winrate: total > 0 ? Math.round((wins / total) * 100) : 0
      };
    };

    const result = {
      soloq: formatEntry(soloqEntry),
      flex: formatEntry(flexEntry),
      unavailable: false
    };

    await this.cache.set(cacheKey, result, 600); // 10min
    return result;
  }

  /**
   * champion-mastery-v4: Obtener maestrias por PUUID
   */
  async getMasteries(puuid, region) {
    if (!puuid) return [];

    const cacheKey = `masteries:${puuid}`;

    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=3`;

    const data = await this.apiClient.request(url);
    if (!data) return [];

    await this.cache.set(cacheKey, data, 3600);
    return data;
  }

  /**
   * Obtener version de Data Dragon
   */
  async getLatestVersion() {
    const cacheKey = 'ddragon:version';

    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      const versions = await response.json();
      const latest = versions[0];

      await this.cache.set(cacheKey, latest, 1800);
      return latest;
    } catch (error) {
      logger.warn('[DataDragon] Error obteniendo version, usando default');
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

      await this.cache.set(cacheKey, champMap, 86400 * 7);
      return champMap;
    } catch (error) {
      logger.warn('[DataDragon] Error obteniendo campeones');
      return {};
    }
  }

  /**
   * Formatear maestrias con nombres de campeones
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
