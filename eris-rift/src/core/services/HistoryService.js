import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';
import { ProfileService } from './ProfileService.js';

/**
 * Servicio de Historial - Obtiene partidas de un jugador
 * 
 * FLUJO (todo basado en PUUID):
 * 1. account-v1: gameName#tagLine → { puuid }
 * 2. match-v5/ids: puuid → ["LA2_123", "LA2_456", ...]
 * 3. match-v5/{id}: matchId → { info: { participants, duration, ... } }
 * 
 * NO requiere summonerId.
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
   */
  async getHistory(gameName, tagLine, region, count = 5) {
    await this.ensureCacheInitialized();

    logger.info(`[HistoryService] Buscando historial: ${gameName}#${tagLine} (${count} partidas)`);

    // ═══════════════════════════════════════════════════════════
    // PASO 1: account-v1 (Riot ID → PUUID)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 1/3] account-v1: Obteniendo PUUID...`);
    
    const account = await this.profileService.getAccount(gameName, tagLine, region);
    
    if (!account || !account.puuid) {
      logger.warn(`[PASO 1/3] FALLIDO - Cuenta no encontrada`);
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }
    
    logger.info(`[PASO 1/3] OK - PUUID: ${account.puuid.substring(0, 20)}...`);

    // ═══════════════════════════════════════════════════════════
    // PASO 2: match-v5/ids (PUUID → Match IDs)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 2/3] match-v5: Obteniendo lista de partidas...`);
    
    const matchIds = await this.getMatchIds(account.puuid, region, count);
    
    if (!matchIds || matchIds.length === 0) {
      logger.info(`[PASO 2/3] Sin partidas encontradas`);
      return {
        gameName: account.gameName,
        tagLine: account.tagLine,
        puuid: account.puuid,
        region,
        matches: [],
        version: await this.profileService.getLatestVersion()
      };
    }
    
    logger.info(`[PASO 2/3] OK - ${matchIds.length} partidas encontradas`);

    // ═══════════════════════════════════════════════════════════
    // PASO 3: match-v5/{id} (Match IDs → Detalles)
    // ═══════════════════════════════════════════════════════════
    logger.info(`[PASO 3/3] match-v5: Obteniendo detalles...`);
    
    const matchPromises = matchIds.map(id => this.getMatchDetails(id, region, account.puuid));
    const matches = await Promise.all(matchPromises);
    const validMatches = matches.filter(m => m !== null);
    
    logger.info(`[PASO 3/3] OK - ${validMatches.length}/${matchIds.length} partidas procesadas`);

    const version = await this.profileService.getLatestVersion();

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
   * match-v5: Obtener lista de Match IDs por PUUID
   */
  async getMatchIds(puuid, region, count) {
    if (!puuid) return [];

    const cacheKey = `matchlist:${puuid}:${count}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[match-v5/ids] Cache HIT`);
      return cached;
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
    
    logger.debug(`[match-v5/ids] GET ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data || !Array.isArray(data)) {
      return [];
    }

    await this.cache.set(cacheKey, data, 300); // 5min
    return data;
  }

  /**
   * match-v5: Obtener detalles de una partida
   */
  async getMatchDetails(matchId, region, puuid) {
    if (!matchId) return null;

    const cacheKey = `match:${matchId}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`[match-v5/{id}] Cache HIT: ${matchId}`);
      return this.formatMatch(cached, puuid);
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/${matchId}`;
    
    logger.debug(`[match-v5/{id}] GET ${url}`);
    
    const data = await this.apiClient.request(url);

    if (!data) {
      return null;
    }

    await this.cache.set(cacheKey, data, 86400 * 7); // 7 días (inmutable)
    return this.formatMatch(data, puuid);
  }

  /**
   * Formatear partida para respuesta
   */
  formatMatch(matchData, puuid) {
    if (!matchData?.info?.participants) {
      return null;
    }

    const info = matchData.info;
    const participant = info.participants.find(p => p.puuid === puuid);
    
    if (!participant) {
      return null;
    }

    const gameEndTime = info.gameEndTimestamp || (info.gameStartTimestamp + info.gameDuration * 1000);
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
      cs,
      csPerMin: (cs / durationMinutes).toFixed(1),
      visionScore: participant.visionScore || 0,
      damage: participant.totalDamageDealtToChampions || 0,
      gold: participant.goldEarned || 0,
      duration: Math.round(durationMinutes),
      queueId: info.queueId,
      queueName: this.getQueueName(info.queueId),
      gameMode: info.gameMode,
      timeAgo: this.formatTimeAgo(gameEndTime),
      items: [
        participant.item0, participant.item1, participant.item2,
        participant.item3, participant.item4, participant.item5, participant.item6
      ].filter(i => i > 0),
      teamPosition: participant.teamPosition || participant.individualPosition || ''
    };
  }

  formatTimeAgo(timestamp) {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return days === 1 ? 'hace 1 día' : `hace ${days} días`;
    if (hours > 0) return hours === 1 ? 'hace 1 hora' : `hace ${hours} horas`;
    if (minutes > 0) return minutes === 1 ? 'hace 1 minuto' : `hace ${minutes} minutos`;
    return 'hace un momento';
  }

  getQueueName(queueId) {
    const queues = {
      420: 'Ranked Solo/Duo',
      440: 'Ranked Flex',
      400: 'Normal Draft',
      430: 'Normal Blind',
      450: 'ARAM',
      490: 'Quickplay',
      900: 'URF',
      1020: 'One for All',
      700: 'Clash',
    };
    return queues[queueId] || `Cola ${queueId}`;
  }
}
