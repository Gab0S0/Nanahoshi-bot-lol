import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from '../../shared/config/index.js';
import { logger } from '../../shared/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function deployCommands() {
  const commands = [];
  
  // Cargar todos los comandos
  const commandsPath = join(__dirname, '../commands');
  const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  logger.info(`Cargando ${commandFiles.length} comandos...`);

  for (const file of commandFiles) {
    const filePath = join(commandsPath, file);
    const command = await import(`file://${filePath}`);
    
    if ('data' in command && 'execute' in command) {
      commands.push(command.data.toJSON());
      logger.info(`  ✓ /${command.data.name}`);
    } else {
      logger.warn(`  ✗ ${file} - Falta 'data' o 'execute'`);
    }
  }

  // Crear cliente REST
  const rest = new REST({ version: '10' }).setToken(config.discord.token);

  try {
    const isGuild = process.argv.includes('--guild');
    
    if (isGuild && config.discord.guildId) {
      // Deploy a guild específico (instantáneo)
      logger.info(`Registrando comandos en guild ${config.discord.guildId}...`);
      
      await rest.put(
        Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
        { body: commands }
      );
      
      logger.info('✓ Comandos registrados en guild (instantáneo)');
    } else {
      // Deploy global (tarda ~1 hora)
      logger.info('Registrando comandos globalmente...');
      
      await rest.put(
        Routes.applicationCommands(config.discord.clientId),
        { body: commands }
      );
      
      logger.info('✓ Comandos registrados globalmente (puede tardar hasta 1 hora)');
    }
  } catch (error) {
    logger.error('Error registrando comandos:', error);
    process.exit(1);
  }
}

// Validar configuración
const validation = config.isValid();
if (!validation.valid) {
  logger.error(`Faltan variables de entorno: ${validation.missing.join(', ')}`);
  logger.error('Copiá .env.example a .env y completá las credenciales');
  process.exit(1);
}

deployCommands();
