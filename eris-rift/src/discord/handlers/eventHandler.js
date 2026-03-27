import { Events } from 'discord.js';
import { logger, logCommand, logError } from '../../shared/logger.js';
import { ErisError } from '../../shared/errors/index.js';
import { handleButton } from './buttonHandler.js';
import { handleAutocomplete } from './autocompleteHandler.js';

/**
 * Configurar todos los event handlers
 */
export function setupEventHandlers(client) {
  // Bot listo
  client.once(Events.ClientReady, () => {
    client.logReady();
  });

  // Interacciones (comandos, botones, autocomplete)
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      // Slash Commands
      if (interaction.isChatInputCommand()) {
        await handleCommand(client, interaction);
      }
      // Botones
      else if (interaction.isButton()) {
        await handleButton(interaction);
      }
      // Autocomplete
      else if (interaction.isAutocomplete()) {
        await handleAutocomplete(client, interaction);
      }
    } catch (error) {
      await handleInteractionError(interaction, error);
    }
  });

  // Errores de Discord
  client.on(Events.Error, (error) => {
    logger.error('Discord client error:', error);
  });

  // Warnings
  client.on(Events.Warn, (warning) => {
    logger.warn('Discord warning:', warning);
  });

  logger.info('Event handlers configurados');
}

/**
 * Manejar ejecución de comando
 */
async function handleCommand(client, interaction) {
  const command = client.commands.get(interaction.commandName);

  if (!command) {
    logger.warn(`Comando no encontrado: ${interaction.commandName}`);
    return;
  }

  logCommand(interaction.commandName, interaction.user.id, interaction.guildId);

  try {
    await command.execute(interaction);
  } catch (error) {
    throw error; // Re-throw para que lo maneje handleInteractionError
  }
}

/**
 * Manejar errores de interacción
 */
async function handleInteractionError(interaction, error) {
  logError(error, { 
    command: interaction.commandName,
    user: interaction.user?.id,
    guild: interaction.guildId
  });

  const errorEmbed = error instanceof ErisError 
    ? error.toEmbed()
    : {
        title: '❌ Error',
        description: 'Ocurrió un error inesperado. Intentá de nuevo.',
        color: 0xF44336,
      };

  try {
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  } catch (e) {
    logger.error('Error enviando mensaje de error:', e);
  }
}
