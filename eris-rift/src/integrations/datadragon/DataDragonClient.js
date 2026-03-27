import { DDRAGON_BASE } from '../../shared/config/constants.js';
import { logger } from '../../shared/logger.js';

/**
 * Cliente para Data Dragon CDN (datos estáticos)
 */
export class DataDragonClient {
  constructor() {
    this.baseUrl = DDRAGON_BASE;
    this.currentVersion = null;
    this.locale = 'es_MX';
  }

  /**
   * Obtener versión actual del juego
   */
  async getCurrentVersion() {
    if (this.currentVersion) {
      return this.currentVersion;
    }

    const url = `${this.baseUrl}/api/versions.json`;
    const response = await fetch(url);
    const versions = await response.json();
    
    this.currentVersion = versions[0];
    logger.info(`Data Dragon version: ${this.currentVersion}`);
    
    return this.currentVersion;
  }

  /**
   * Obtener datos de todos los campeones
   */
  async getChampions() {
    const version = await this.getCurrentVersion();
    const url = `${this.baseUrl}/cdn/${version}/data/${this.locale}/champion.json`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    return data.data;
  }

  /**
   * Obtener datos detallados de un campeón
   */
  async getChampionDetails(championName) {
    const version = await this.getCurrentVersion();
    const url = `${this.baseUrl}/cdn/${version}/data/${this.locale}/champion/${championName}.json`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    return data.data[championName];
  }

  /**
   * Obtener datos de todos los items
   */
  async getItems() {
    const version = await this.getCurrentVersion();
    const url = `${this.baseUrl}/cdn/${version}/data/${this.locale}/item.json`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    return data.data;
  }

  /**
   * Generar URL de imagen de campeón
   */
  getChampionImageUrl(championName) {
    return `${this.baseUrl}/cdn/${this.currentVersion}/img/champion/${championName}.png`;
  }

  /**
   * Generar URL de icono de perfil
   */
  getProfileIconUrl(iconId) {
    return `${this.baseUrl}/cdn/${this.currentVersion}/img/profileicon/${iconId}.png`;
  }

  /**
   * Generar URL de imagen de item
   */
  getItemImageUrl(itemId) {
    return `${this.baseUrl}/cdn/${this.currentVersion}/img/item/${itemId}.png`;
  }
}
