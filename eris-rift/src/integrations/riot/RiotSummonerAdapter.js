import { RiotApiClient } from './RiotApiClient.js';
import { getPlatformUrl } from '../../shared/config/regions.js';
import { logger } from '../../shared/logger.js';

/**
 * Adapter para Summoner API (summoner-v4)
 */
export class RiotSummonerAdapter {
  constructor(apiClient = new RiotApiClient()) {
    this.apiClient = apiClient;
  }

  /**
   * Obtener summoner por PUUID
   */
  async getByPuuid(puuid, region) {
    const platformUrl = getPlatformUrl(region);
    const url = `${platformUrl}/lol/summoner/v4/summoners/by-puuid/${puuid}`;

    logger.debug(`Buscando summoner por PUUID`);

    const data = await this.apiClient.request(url);

    if (!data) return null;

    return {
      id: data.id,
      accountId: data.accountId,
      puuid: data.puuid,
      profileIconId: data.profileIconId,
      revisionDate: data.revisionDate,
      summonerLevel: data.summonerLevel,
    };
  }
}
