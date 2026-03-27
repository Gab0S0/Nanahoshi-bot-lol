import { RiotApiClient } from './RiotApiClient.js';
import { getRegionalUrl } from '../../shared/config/regions.js';
import { PlayerNotFoundError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Adapter para Riot Account API (account-v1)
 * Obtiene PUUID desde Riot ID
 */
export class RiotAccountAdapter {
  constructor(apiClient = new RiotApiClient()) {
    this.apiClient = apiClient;
  }

  /**
   * Obtener PUUID desde Riot ID
   * @param {string} gameName - Nombre del jugador
   * @param {string} tagLine - Tag del jugador
   * @param {string} region - Región (para determinar routing)
   */
  async getByRiotId(gameName, tagLine, region) {
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;

    logger.debug(`Buscando cuenta: ${gameName}#${tagLine}`);

    const data = await this.apiClient.request(url, 1); // Alta prioridad

    if (!data) {
      throw new PlayerNotFoundError(`${gameName}#${tagLine}`, region);
    }

    return {
      puuid: data.puuid,
      gameName: data.gameName,
      tagLine: data.tagLine,
    };
  }

  /**
   * Obtener cuenta por PUUID
   */
  async getByPuuid(puuid, region) {
    const regionalUrl = getRegionalUrl(region);
    const url = `${regionalUrl}/riot/account/v1/accounts/by-puuid/${puuid}`;

    return this.apiClient.request(url);
  }
}
