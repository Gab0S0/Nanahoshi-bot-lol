import { RiotApiClient } from './RiotApiClient.js';
import { getRegionalUrl } from '../../shared/config/regions.js';
import { logger } from '../../shared/logger.js';

/**
 * Adapter para Match API (match-v5)
 */
export class RiotMatchAdapter {
  constructor(apiClient = new RiotApiClient()) {
    this.apiClient = apiClient;
  }

  /**
   * Obtener lista de match IDs por PUUID
   */
  async getMatchIdsByPuuid(puuid, region, options = {}) {
    const { start = 0, count = 20, queue, type } = options;
    const regionalUrl = getRegionalUrl(region);
    
    let url = `${regionalUrl}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}`;
    if (queue) url += `&queue=${queue}`;
    if (type) url += `&type=${type}`;

    logger.debug(`Buscando match IDs`);

    return this.apiClient.request(url) || [];
  }

  /**
   * Obtener detalles de una partida
   */
  async getMatch(matchId, region) {
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/${matchId}`;

    logger.debug(`Buscando detalles de partida: ${matchId}`);

    return this.apiClient.request(url);
  }

  /**
   * Obtener timeline de una partida
   */
  async getMatchTimeline(matchId, region) {
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/lol/match/v5/matches/${matchId}/timeline`;

    return this.apiClient.request(url);
  }
}
