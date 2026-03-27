import { readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { logger } from '../../shared/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Cargar todos los comandos en el cliente
 */
export async function loadCommands(client) {
  const commandsPath = join(__dirname, '../commands');
  const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  logger.info('Cargando comandos...');

  for (const file of commandFiles) {
    try {
      const filePath = join(commandsPath, file);
      const command = await import(`file://${filePath}`);
      
      if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        logger.info(`  ✓ /${command.data.name}`);
      } else {
        logger.warn(`  ✗ ${file} - Falta 'data' o 'execute'`);
      }
    } catch (error) {
      logger.error(`  ✗ ${file} - Error: ${error.message}`);
    }
  }

  logger.info(`Total: ${client.commands.size} comandos cargados`);
}

/**
 * Obtener comando por nombre
 */
export function getCommand(client, commandName) {
  return client.commands.get(commandName);
}
