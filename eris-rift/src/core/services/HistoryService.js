import { RiotApiClient } from '../../integrations/riot/RiotApiClient.js';
import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { getRegionalUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';
import { ProfileService } from './ProfileService.js';

/**
 * Servicio de Historial - Obtiene partidas de un jugador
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

    // 1. Obtener PUUID
    const account = await this.profileService.getAccount(gameName, tagLine, region);
    if (!account) {
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }

    // 2. Obtener lista de match IDs (caché 5min)
    const matchIds = await this.getMatchIds(account.puuid, region, count);

    // 3. Obtener detalles de cada partida
    const matches = await Promise.all(
      matchIds.map(id => this.getMatchDetails(id, region, account.puuid))
    );

    // 4. Obtener versión y datos de campeones
    const version = await this.profileService.getLatestVersion();

    return {
      gameName: account.gameName,
      tagLine: account.tagLine,
      puuid: account.puuid,
      region,
      matches: matches.filter(m => m !== null),
      version
    };
  }

  /**
   * Obtener lista de Match IDs
   */
  async getMatchIds(puuid, region, count) {
    const cacheKey = `matchlist:${puuid}:${count}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return cached;
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
    
    logger.debug(`Buscando partidas de ${puuid}`);
    const data = await this.apiClient.request(url);

    if (data && data.length > 0) {
      // Guardar en caché (5min)
      await this.cache.set(cacheKey, data, 300);
    }

    return data || [];
  }

  /**
   * Obtener detalles de una partida
   */
  async getMatchDetails(matchId, region, puuid) {
    const cacheKey = `match:${matchId}`;
    
    // Las partidas son inmutables, caché permanente
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      logger.debug(`Cache HIT: ${cacheKey}`);
      return this.formatMatch(cached, puuid);
    }

    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/${matchId}`;
    
    const data = await this.apiClient.request(url);

    if (!data) {
      return null;
    }

    // Guardar en caché (7 días - las partidas no cambian)
    await this.cache.set(cacheKey, data, 86400 * 7);

    return this.formatMatch(data, puuid);
  }

  /**
   * Formatear partida para respuesta
   */
  formatMatch(matchData, puuid) {
    const info = matchData.info;
    
    // Encontrar al jugador en la partida
    const participant = info.participants.find(p => p.puuid === puuid);
    if (!participant) {
      return null;
    }

    // Calcular tiempo transcurrido
    const gameEndTime = info.gameEndTimestamp || (info.gameStartTimestamp + info.gameDuration * 1000);
    const timeAgo = this.formatTimeAgo(gameEndTime);

    // Calcular CS total
    const cs = participant.totalMinionsKilled + (participant.neutralMinionsKilled || 0);
    const durationMinutes = info.gameDuration / 60;

    return {
      matchId: matchData.metadata.matchId,
      championName: participant.championName,
      championId: participant.championId,
      win: participant.win,
      kills: participant.kills,
      deaths: participant.deaths,
      assists: participant.assists,
      kda: ((participant.kills + participant.assists) / Math.max(participant.deaths, 1)).toFixed(2),
      cs: cs,
      csPerMin: (cs / durationMinutes).toFixed(1),
      visionScore: participant.visionScore,
      damage: participant.totalDamageDealtToChampions,
      gold: participant.goldEarned,
      duration: Math.round(durationMinutes),
      queueId: info.queueId,
      queueName: this.getQueueName(info.queueId),
      gameMode: info.gameMode,
      timeAgo,
      // Datos adicionales
      items: [
        participant.item0, participant.item1, participant.item2,
        participant.item3, participant.item4, participant.item5, participant.item6
      ].filter(i => i > 0),
      summoner1: participant.summoner1Id,
      summoner2: participant.summoner2Id,
      teamPosition: participant.teamPosition || participant.individualPosition || 'N/A'
    };
  }

  /**
   * Formatear tiempo transcurrido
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
   * Obtener nombre de cola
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
      830: 'Co-op vs AI (Intro)',
      840: 'Co-op vs AI (Beginner)',
      850: 'Co-op vs AI (Intermediate)',
    };
    return queues[queueId] || `Cola ${queueId}`;
  }
}
