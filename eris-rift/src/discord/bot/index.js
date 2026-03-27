import { ErisClient } from './client.js';
import { config } from '../../shared/config/index.js';
import { logger } from '../../shared/logger.js';
import { loadCommands } from '../handlers/commandHandler.js';
import { setupEventHandlers } from '../handlers/eventHandler.js';

async function main() {
  // Validar configuración
  const validation = config.isValid();
  if (!validation.valid) {
    logger.error('═══════════════════════════════════════════');
    logger.error('  ERROR: Faltan variables de entorno');
    logger.error('═══════════════════════════════════════════');
    logger.error(`Faltantes: ${validation.missing.join(', ')}`);
    logger.error('');
    logger.error('Pasos para solucionar:');
    logger.error('  1. cp .env.example .env');
    logger.error('  2. Editá .env con tus credenciales');
    logger.error('  3. yarn start');
    logger.error('═══════════════════════════════════════════');
    process.exit(1);
  }

  // Crear cliente
  const client = new ErisClient();

  // Cargar comandos
  await loadCommands(client);

  // Configurar event handlers
  setupEventHandlers(client);

  // Login
  try {
    logger.info('Conectando a Discord...');
    await client.login(config.discord.token);
  } catch (error) {
    logger.error('Error al conectar:', error.message);
    
    if (error.message.includes('TOKEN_INVALID')) {
      logger.error('El DISCORD_TOKEN es inválido. Verificá tu .env');
    }
    
    process.exit(1);
  }
}

// Manejo de errores no capturados
process.on('unhandledRejection', (error) => {
  logger.error('Unhandled Rejection:', error);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Apagando bot...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Apagando bot...');
  process.exit(0);
});

main();
