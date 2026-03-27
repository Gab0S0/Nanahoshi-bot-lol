import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { logger } from '../../shared/logger.js';

/**
 * Cliente de Discord extendido para Eris Rift
 */
export class ErisClient extends Client {
  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
      ],
    });

    // Colección de comandos
    this.commands = new Collection();

    // Metadata del bot
    this.startTime = null;
    this.version = '1.0.0';
  }

  /**
   * Obtener uptime del bot
   */
  getUptime() {
    if (!this.startTime) return 'No iniciado';
    const diff = Date.now() - this.startTime;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  }

  /**
   * Log de inicio
   */
  logReady() {
    this.startTime = Date.now();
    logger.info('═══════════════════════════════════════════');
    logger.info('         ERIS RIFT - Bot Iniciado          ');
    logger.info('═══════════════════════════════════════════');
    logger.info(`Usuario: ${this.user.tag}`);
    logger.info(`Servidores: ${this.guilds.cache.size}`);
    logger.info(`Comandos: ${this.commands.size}`);
    logger.info('═══════════════════════════════════════════');
  }
}
