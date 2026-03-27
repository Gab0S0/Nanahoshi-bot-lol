import { RiotApiClient } from './RiotApiClient.js';
import { getPlatformUrl } from '../../shared/config/regions.js';
import { logger } from '../../shared/logger.js';

/**
 * Adapter para League API (league-v4)
 * Obtiene información de ranked
 */
export class RiotLeagueAdapter {
  constructor(apiClient = new RiotApiClient()) {
    this.apiClient = apiClient;
  }

  /**
   * Obtener entradas de liga por summoner ID
   */
  async getBySummonerId(summonerId, region) {
    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/league/v4/entries/by-summoner/${summonerId}`;

    logger.debug(`Buscando ranked info`);

    const data = await this.apiClient.request(url);

    if (!data || data.length === 0) {
      return [];
    }

    return data.map(entry => ({
      queueType: entry.queueType,
      tier: entry.tier,
      rank: entry.rank,
      leaguePoints: entry.leaguePoints,
      wins: entry.wins,
      losses: entry.losses,
      hotStreak: entry.hotStreak,
      veteran: entry.veteran,
      freshBlood: entry.freshBlood,
      inactive: entry.inactive,
    }));
  }
}
