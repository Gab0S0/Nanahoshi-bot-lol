import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl, getPlatformUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Perfil - Obtiene datos completos de un jugador
 * 
 * Flujo de datos:
 * 1. account-v1: gameName#tagLine → { puuid, gameName, tagLine }
 * 2. summoner-v4: puuid → { id, summonerLevel, profileIconId }
 * 3. league-v4: summonerId → [{ tier, rank, lp, wins, losses }]
 * 4. champion-mastery-v4: puuid → [{ championId, level, points }]
 * 
 * Formato de entrada esperado: "NombreJugador#TAG"
 * Ejemplo: "Faker#KR1", "MiNombre#LAS"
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
   * @param {string} gameName - Nombre del jugador (parte antes del #)
   * @param {string} tagLine - Tag del jugador (parte después del #)
   * @param {string} region - Región (LAS, NA, EUW, etc.)
   */
  async getProfile(gameName, tagLine, region) {
    await this.ensureCacheInitialized();

    logger.info(`[ProfileService] Iniciando búsqueda de perfil: ${gameName}#${tagLine} en ${region}`);

    // ═══════════════════════════════════════════════════════════
    // PASO 1: Obtener cuenta (Riot ID → PUUID)
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 1/4] Obteniendo cuenta desde account-v1...`);
    
    const account = await this.getAccount(gameName, tagLine, region);
    
    if (!account) {
      logger.warn(`[PASO 1/4] FALLIDO - Cuenta no encontrada: ${gameName}#${tagLine}`);
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }
    
    if (!account.puuid) {
      logger.error(`[PASO 1/4] ERROR - Cuenta sin PUUID: ${JSON.stringify(account)}`);
      throw new ErisError('La API retornó una cuenta sin PUUID', 'INVALID_ACCOUNT_DATA');
    }
    
    logger.info(`[PASO 1/4] OK - PUUID obtenido: ${account.puuid.substring(0, 20)}...`);

    // ═══════════════════════════════════════════════════════════
    // PASO 2: Obtener datos de summoner (PUUID → SummonerID + datos)
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 2/4] Obteniendo summoner desde summoner-v4...`);
    
    const summoner = await this.getSummoner(account.puuid, region);
    
    if (!summoner) {
      logger.error(`[PASO 2/4] FALLIDO - Summoner no encontrado para PUUID: ${account.puuid}`);
      throw new ErisError(
        `No se encontró el summoner para ${gameName}#${tagLine}. El jugador puede no tener cuenta de LoL en ${region}.`,
        'SUMMONER_NOT_FOUND'
      );
    }
    
    if (!summoner.id) {
      logger.error(`[PASO 2/4] ERROR - Summoner sin ID: ${JSON.stringify(summoner)}`);
      throw new ErisError('La API retornó un summoner sin ID', 'INVALID_SUMMONER_DATA');
    }
    
    logger.info(`[PASO 2/4] OK - SummonerID: ${summoner.id}, Nivel: ${summoner.summonerLevel}`);

    // ═══════════════════════════════════════════════════════════
    // PASO 3: Obtener rangos (SummonerID → Ranks)
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 3/4] Obteniendo rangos desde league-v4...`);
    
    const ranks = await this.getRanks(summoner.id, region);
    
    logger.info(`[PASO 3/4] OK - ${ranks.length} entradas de ranked encontradas`);

    // ═══════════════════════════════════════════════════════════
    // PASO 4: Obtener maestrías (PUUID → Top Champions)
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 4/4] Obteniendo maestrías desde champion-mastery-v4...`);
    
    const masteries = await this.getMasteries(account.puuid, region);
    
    logger.info(`[PASO 4/4] OK - ${masteries.length} maestrías encontradas`);

    // ═══════════════════════════════════════════════════════════
    // PASO FINAL: Construir respuesta
    // ═══════════════════════════════════════════════════════════
    const version = await this.getLatestVersion();
    
    logger.info(`[ProfileService] Perfil completo obtenido para ${account.gameName}#${account.tagLine}`);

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
   * Obtener cuenta por Riot ID (account-v1)
   * @returns {{ puuid: string, gameName: string, tagLine: string } | null}
   */
  async getAccount(gameName, tagLine, region) {
    const cacheKey = `account:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
    
    // Intentar caché
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getAccount] Cache HIT: ${cacheKey}`);
      return cached;
    }

    // Llamar API
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
    
    logger.debug(`[getAccount] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url, 1);

    if (!data) {
      logger.debug(`[getAccount] API retornó null (404)`);
      return null;
    }

    logger.debug(`[getAccount] Respuesta API: puuid=${data.puuid?.substring(0, 20)}..., gameName=${data.gameName}, tagLine=${data.tagLine}`);

    // Guardar en caché (24h)
    await this.cache.set(cacheKey, data, 86400);
    
    return data;
  }

  /**
   * Obtener summoner por PUUID (summoner-v4)
   * @returns {{ id: string, summonerLevel: number, profileIconId: number } | null}
   */
  async getSummoner(puuid, region) {
    if (!puuid) {
      logger.error(`[getSummoner] ERROR: puuid es ${puuid}`);
      return null;
    }

    const cacheKey = `summoner:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getSummoner] Cache HIT: ${cacheKey}`);
      // DEBUG: Verificar que el cache tiene id
      logger.info(`[getSummoner] Cache data keys: ${Object.keys(cached).join(', ')}`);
      logger.info(`[getSummoner] Cache data.id: ${cached.id}`);
      if (!cached.id) {
        logger.warn(`[getSummoner] Cache corrupto (sin id), invalidando...`);
        await this.cache.del(cacheKey);
        // Continuar a hacer request
      } else {
        return cached;
      }
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/summoner/v4/summoners/by-puuid/${puuid}`;
    
    logger.info(`[getSummoner] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      logger.debug(`[getSummoner] API retornó null (404)`);
      return null;
    }

    // DEBUG: Log completo del objeto retornado
    logger.info(`[getSummoner] Respuesta completa: ${JSON.stringify(data)}`);
    logger.info(`[getSummoner] Campos recibidos: ${Object.keys(data).join(', ')}`);
    logger.info(`[getSummoner] data.id = ${data.id} (tipo: ${typeof data.id})`);
    logger.info(`[getSummoner] data.accountId = ${data.accountId}`);
    logger.info(`[getSummoner] data.summonerLevel = ${data.summonerLevel}`);

    // Validar que tiene id antes de cachear
    if (!data.id) {
      logger.error(`[getSummoner] ¡ALERTA! La API no retornó campo 'id'. Respuesta: ${JSON.stringify(data)}`);
      // No cachear datos incompletos
      return data; // Retornar igual para que falle arriba con error claro
    }

    // Guardar en caché (1h)
    await this.cache.set(cacheKey, data, 3600);

    return data;
  }

  /**
   * Obtener rangos por Summoner ID (league-v4)
   * @returns {Array<{ queueType, tier, rank, leaguePoints, wins, losses }>}
   */
  async getRanks(summonerId, region) {
    if (!summonerId) {
      logger.error(`[getRanks] ERROR: summonerId es ${summonerId}`);
      return [];
    }

    const cacheKey = `ranks:${summonerId}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getRanks] Cache HIT: ${cacheKey}`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/league/v4/entries/by-summoner/${summonerId}`;
    
    logger.debug(`[getRanks] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      logger.debug(`[getRanks] API retornó null, retornando array vacío`);
      return [];
    }

    logger.debug(`[getRanks] Respuesta API: ${data.length} entradas`);

    // Guardar en caché (10min)
    await this.cache.set(cacheKey, data, 600);

    return data;
  }

  /**
   * Obtener maestrías por PUUID (champion-mastery-v4)
   * @returns {Array<{ championId, championLevel, championPoints }>}
   */
  async getMasteries(puuid, region) {
    if (!puuid) {
      logger.error(`[getMasteries] ERROR: puuid es ${puuid}`);
      return [];
    }

    const cacheKey = `masteries:${puuid}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getMasteries] Cache HIT: ${cacheKey}`);
      return cached;
    }

    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=3`;
    
    logger.debug(`[getMasteries] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      logger.debug(`[getMasteries] API retornó null, retornando array vacío`);
      return [];
    }

    logger.debug(`[getMasteries] Respuesta API: ${data.length} maestrías`);

    // Guardar en caché (1h)
    await this.cache.set(cacheKey, data, 3600);

    return data;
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
      
      logger.debug(`[getLatestVersion] Versión actual: ${latest}`);
      
      // Guardar en caché (30min)
      await this.cache.set(cacheKey, latest, 1800);
      
      return latest;
    } catch (error) {
      logger.warn('[getLatestVersion] Error obteniendo versión, usando default 14.24.1');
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
      
      logger.debug(`[getChampionsData] ${Object.keys(champMap).length} campeones cargados`);
      
      // Guardar en caché (7 días)
      await this.cache.set(cacheKey, champMap, 86400 * 7);
      
      return champMap;
    } catch (error) {
      logger.warn('[getChampionsData] Error obteniendo datos de campeones');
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

    if (!Array.isArray(ranks)) {
      return result;
    }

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
