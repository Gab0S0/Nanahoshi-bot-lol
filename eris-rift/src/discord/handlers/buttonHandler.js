import { logger } from '../../shared/logger.js';

/**
 * Manejar interacciones de botones
 */
export async function handleButton(interaction) {
  const [action, ...params] = interaction.customId.split('_');

  logger.debug(`Botón presionado: ${action}`, { params });

  switch (action) {
    case 'historial':
      await handleHistorialButton(interaction, params);
      break;
    
    case 'refresh':
      await handleRefreshButton(interaction, params);
      break;
    
    case 'match':
      await handleMatchButton(interaction, params);
      break;
    
    case 'cooldown':
      await handleCooldownButton(interaction, params);
      break;
    
    case 'build':
      await handleBuildButton(interaction, params);
      break;

    default:
      await interaction.reply({ 
        content: 'Botón no reconocido', 
        ephemeral: true 
      });
  }
}

// Handlers placeholder para MVP
async function handleHistorialButton(interaction, params) {
  await interaction.reply({ 
    content: '📜 [Mock] Cargando historial...', 
    ephemeral: true 
  });
}

async function handleRefreshButton(interaction, params) {
  await interaction.reply({ 
    content: '🔄 [Mock] Actualizando datos...', 
    ephemeral: true 
  });
}

async function handleMatchButton(interaction, params) {
  await interaction.reply({ 
    content: '📊 [Mock] Cargando detalles de partida...', 
    ephemeral: true 
  });
}

async function handleCooldownButton(interaction, params) {
  await interaction.reply({ 
    content: '⏱️ [Mock] Cargando cooldowns...', 
    ephemeral: true 
  });
}

async function handleBuildButton(interaction, params) {
  await interaction.reply({ 
    content: '🛠️ [Mock] Cargando build...', 
    ephemeral: true 
  });
}
