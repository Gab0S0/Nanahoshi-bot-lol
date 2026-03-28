import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';
import { ProfileService } from './ProfileService.js';

/**
 * Servicio de Historial - Obtiene partidas de un jugador
 * 
 * Flujo de datos:
 * 1. account-v1: gameName#tagLine → { puuid }
 * 2. match-v5/ids: puuid → ["LA2_123", "LA2_456", ...]
 * 3. match-v5/{id}: matchId → { info: { participants, duration, ... } }
 * 
 * Formato de entrada esperado: "NombreJugador#TAG"
 */
export class HistoryService {
  constructor() {
    this.apiClient = new RiotApiClient();
    this.cache = new CacheManager();
    this.profileService = new ProfileService();
    this.cacheInitialized = false;
  }

  async ensureCacheInitialized() {
    if (!this.cacheInitialized) {
      await this.cache.initialize();
      this.cacheInitialized = true;
    }
  }

  /**
   * Obtener historial de partidas
   * @param {string} gameName - Nombre del jugador
   * @param {string} tagLine - Tag del jugador
   * @param {string} region - Región
   * @param {number} count - Cantidad de partidas (1-10)
   */
  async getHistory(gameName, tagLine, region, count = 5) {
    await this.ensureCacheInitialized();

    logger.info(`[HistoryService] Iniciando búsqueda de historial: ${gameName}#${tagLine} en ${region} (${count} partidas)`);

    // ═══════════════════════════════════════════════════════════
    // PASO 1: Obtener cuenta (Riot ID → PUUID)
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 1/3] Obteniendo cuenta desde account-v1...`);
    
    const account = await this.profileService.getAccount(gameName, tagLine, region);
    
    if (!account) {
      logger.warn(`[PASO 1/3] FALLIDO - Cuenta no encontrada: ${gameName}#${tagLine}`);
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }
    
    if (!account.puuid) {
      logger.error(`[PASO 1/3] ERROR - Cuenta sin PUUID`);
      throw new ErisError('La API retornó una cuenta sin PUUID', 'INVALID_ACCOUNT_DATA');
    }
    
    logger.info(`[PASO 1/3] OK - PUUID: ${account.puuid.substring(0, 20)}...`);

    // ═══════════════════════════════════════════════════════════
    // PASO 2: Obtener lista de Match IDs
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 2/3] Obteniendo match IDs desde match-v5...`);
    
    const matchIds = await this.getMatchIds(account.puuid, region, count);
    
    if (!matchIds || matchIds.length === 0) {
      logger.info(`[PASO 2/3] Sin partidas encontradas para ${gameName}#${tagLine}`);
      return {
        gameName: account.gameName,
        tagLine: account.tagLine,
        puuid: account.puuid,
        region,
        matches: [],
        version: await this.profileService.getLatestVersion()
      };
    }
    
    logger.info(`[PASO 2/3] OK - ${matchIds.length} match IDs encontrados`);

    // ═══════════════════════════════════════════════════════════
    // PASO 3: Obtener detalles de cada partida
    // ═══════════════════════════════════════════════════════════
    logger.debug(`[PASO 3/3] Obteniendo detalles de ${matchIds.length} partidas...`);
    
    const matchPromises = matchIds.map(id => this.getMatchDetails(id, region, account.puuid));
    const matches = await Promise.all(matchPromises);
    
    // Filtrar partidas que fallaron
    const validMatches = matches.filter(m => m !== null);
    
    logger.info(`[PASO 3/3] OK - ${validMatches.length}/${matchIds.length} partidas obtenidas`);

    // ═══════════════════════════════════════════════════════════
    // PASO FINAL: Construir respuesta
    // ═══════════════════════════════════════════════════════════
    const version = await this.profileService.getLatestVersion();

    logger.info(`[HistoryService] Historial completo obtenido para ${account.gameName}#${account.tagLine}`);

    return {
      gameName: account.gameName,
      tagLine: account.tagLine,
      puuid: account.puuid,
      region,
      matches: validMatches,
      version
    };
  }

  /**
   * Obtener lista de Match IDs (match-v5)
   * @returns {string[]} Array de match IDs
   */
  async getMatchIds(puuid, region, count) {
    if (!puuid) {
      logger.error(`[getMatchIds] ERROR: puuid es ${puuid}`);
      return [];
    }

    const cacheKey = `matchlist:${puuid}:${count}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getMatchIds] Cache HIT: ${cacheKey}`);
      return cached;
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
    
    logger.debug(`[getMatchIds] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data || !Array.isArray(data)) {
      logger.debug(`[getMatchIds] API retornó null o no es array`);
      return [];
    }

    logger.debug(`[getMatchIds] Respuesta API: ${data.length} match IDs`);

    // Guardar en caché (5min)
    await this.cache.set(cacheKey, data, 300);

    return data;
  }

  /**
   * Obtener detalles de una partida (match-v5)
   * @returns {Object | null} Datos formateados de la partida
   */
  async getMatchDetails(matchId, region, puuid) {
    if (!matchId) {
      logger.error(`[getMatchDetails] ERROR: matchId es ${matchId}`);
      return null;
    }

    const cacheKey = `match:${matchId}`;
    
    // Las partidas son inmutables, caché largo
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[getMatchDetails] Cache HIT: ${cacheKey}`);
      return this.formatMatch(cached, puuid);
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/${matchId}`;
    
    logger.debug(`[getMatchDetails] Llamando API: ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      logger.debug(`[getMatchDetails] API retornó null para ${matchId}`);
      return null;
    }

    // Guardar en caché (7 días - las partidas no cambian)
    await this.cache.set(cacheKey, data, 86400 * 7);

    return this.formatMatch(data, puuid);
  }

  /**
   * Formatear datos de partida para respuesta
   */
  formatMatch(matchData, puuid) {
    if (!matchData || !matchData.info) {
      logger.warn(`[formatMatch] matchData inválido`);
      return null;
    }

    const info = matchData.info;
    
    // Encontrar al jugador en la partida
    const participant = info.participants?.find(p => p.puuid === puuid);
    if (!participant) {
      logger.warn(`[formatMatch] Jugador no encontrado en partida ${matchData.metadata?.matchId}`);
      return null;
    }

    // Calcular tiempo transcurrido
    const gameEndTime = info.gameEndTimestamp || (info.gameStartTimestamp + info.gameDuration * 1000);
    const timeAgo = this.formatTimeAgo(gameEndTime);

    // Calcular CS total
    const cs = (participant.totalMinionsKilled || 0) + (participant.neutralMinionsKilled || 0);
    const durationMinutes = Math.max(info.gameDuration / 60, 1);

    return {
      matchId: matchData.metadata?.matchId || 'Unknown',
      championName: participant.championName || 'Unknown',
      championId: participant.championId,
      win: participant.win || false,
      kills: participant.kills || 0,
      deaths: participant.deaths || 0,
      assists: participant.assists || 0,
      kda: ((participant.kills + participant.assists) / Math.max(participant.deaths, 1)).toFixed(2),
      cs: cs,
      csPerMin: (cs / durationMinutes).toFixed(1),
      visionScore: participant.visionScore || 0,
      damage: participant.totalDamageDealtToChampions || 0,
      gold: participant.goldEarned || 0,
      duration: Math.round(durationMinutes),
      queueId: info.queueId,
      queueName: this.getQueueName(info.queueId),
      gameMode: info.gameMode,
      timeAgo,
      items: [
        participant.item0, participant.item1, participant.item2,
        participant.item3, participant.item4, participant.item5, participant.item6
      ].filter(i => i > 0),
      summoner1: participant.summoner1Id,
      summoner2: participant.summoner2Id,
      teamPosition: participant.teamPosition || participant.individualPosition || ''
    };
  }

  /**
   * Formatear tiempo transcurrido en español
   */
  formatTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) {
      return days === 1 ? 'hace 1 día' : `hace ${days} días`;
    }
    if (hours > 0) {
      return hours === 1 ? 'hace 1 hora' : `hace ${hours} horas`;
    }
    if (minutes > 0) {
      return minutes === 1 ? 'hace 1 minuto' : `hace ${minutes} minutos`;
    }
    return 'hace un momento';
  }

  /**
   * Obtener nombre de cola en español
   */
  getQueueName(queueId) {
    const queues = {
      420: 'Ranked Solo/Duo',
      440: 'Ranked Flex',
      400: 'Normal Draft',
      430: 'Normal Blind',
      450: 'ARAM',
      900: 'URF',
      1020: 'One for All',
      1300: 'Nexus Blitz',
      1400: 'Ultimate Spellbook',
      490: 'Normal Quickplay',
      700: 'Clash',
      720: 'ARAM Clash',
      830: 'Co-op vs IA (Intro)',
      840: 'Co-op vs IA (Beginner)',
      850: 'Co-op vs IA (Intermediate)',
    };
    return queues[queueId] || `Cola ${queueId}`;
  }
}
