import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { logger } from '../../shared/logger.js';
import { ProfileService } from '../../core/services/ProfileService.js';
import { HistoryService } from '../../core/services/HistoryService.js';
import { EMBED_COLORS, TIERS } from '../../shared/config/constants.js';

const profileService = new ProfileService();
const historyService = new HistoryService();

/**
 * Manejar interacciones de botones
 * 
 * Formato de customId: accion_param1_param2_...
 * Ejemplos:
 *   historial_DixDi_LAS_LAS
 *   refresh_DixDi_LAS_LAS
 *   perfil_DixDi_LAS_LAS
 *   history_next_DixDi_LAS_2
 */
export async function handleButton(interaction) {
  const parts = interaction.customId.split('_');
  const action = parts[0];

  logger.info(`[Button] Acción: ${action}, Params: ${parts.slice(1).join(', ')}`);

  try {
    switch (action) {
      case 'historial':
        await handleVerHistorial(interaction, parts);
        break;
      
      case 'perfil':
        await handleVerPerfil(interaction, parts);
        break;
      
      case 'refresh':
        await handleRefresh(interaction, parts);
        break;
      
      case 'history':
        await handleHistoryNavigation(interaction, parts);
        break;

      default:
        logger.warn(`[Button] Acción no reconocida: ${action}`);
        await interaction.reply({ 
          content: `Botón no implementado: ${action}`, 
          ephemeral: true 
        });
    }
  } catch (error) {
    logger.error('[Button] Error:', error);
    
    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription('Ocurrió un error procesando el botón.')
      .setColor(EMBED_COLORS.ERROR)
      .setFooter({ text: error.message });

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  }
}

/**
 * Botón "Ver Historial" desde /perfil
 * customId: historial_gameName_tagLine_region
 */
async function handleVerHistorial(interaction, parts) {
  await interaction.deferReply();

  // Parsear params: historial_DixDi_LAS_LAS
  const [, gameName, tagLine, region] = parts;

  if (!gameName || !tagLine || !region) {
    return interaction.editReply({ 
      content: '❌ Parámetros inválidos en el botón.', 
      ephemeral: true 
    });
  }

  logger.info(`[Button] Ver historial de ${gameName}#${tagLine} en ${region}`);

  const history = await historyService.getHistory(gameName, tagLine, region, 5);

  if (history.matches.length === 0) {
    const noMatchesEmbed = new EmbedBuilder()
      .setTitle(`📜 Historial de ${history.gameName}`)
      .setDescription('No se encontraron partidas recientes.')
      .setColor(EMBED_COLORS.WARNING);
    
    return interaction.editReply({ embeds: [noMatchesEmbed] });
  }

  const embed = buildHistoryEmbed(history);
  const row = buildHistoryButtons(gameName, tagLine, region, 0, history.matches.length);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

/**
 * Botón "Ver Perfil" desde /historial
 * customId: perfil_gameName_tagLine_region
 */
async function handleVerPerfil(interaction, parts) {
  await interaction.deferReply();

  const [, gameName, tagLine, region] = parts;

  if (!gameName || !tagLine || !region) {
    return interaction.editReply({ 
      content: '❌ Parámetros inválidos en el botón.', 
      ephemeral: true 
    });
  }

  logger.info(`[Button] Ver perfil de ${gameName}#${tagLine} en ${region}`);

  const profile = await profileService.getProfile(gameName, tagLine, region);
  const embed = buildProfileEmbed(profile);

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`historial_${gameName}_${tagLine}_${region}`)
        .setLabel('Ver Historial')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📜'),
      new ButtonBuilder()
        .setCustomId(`refresh_${gameName}_${tagLine}_${region}`)
        .setLabel('Actualizar')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🔄')
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}

/**
 * Botón "Actualizar" - Refresca los datos
 * customId: refresh_gameName_tagLine_region
 */
async function handleRefresh(interaction, parts) {
  await interaction.deferUpdate();

  const [, gameName, tagLine, region] = parts;

  if (!gameName || !tagLine || !region) {
    return interaction.followUp({ 
      content: '❌ Parámetros inválidos.', 
      ephemeral: true 
    });
  }

  logger.info(`[Button] Actualizar ${gameName}#${tagLine} en ${region}`);

  // Obtener perfil actualizado
  const profile = await profileService.getProfile(gameName, tagLine, region);
  const embed = buildProfileEmbed(profile);

  // Agregar indicador de actualización
  embed.setFooter({ 
    text: `Actualizado ahora | Región: ${profile.region} | Parche ${profile.version}` 
  });

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`historial_${gameName}_${tagLine}_${region}`)
        .setLabel('Ver Historial')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📜'),
      new ButtonBuilder()
        .setCustomId(`refresh_${gameName}_${tagLine}_${region}`)
        .setLabel('Actualizar')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🔄')
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}

/**
 * Botones de navegación del historial (Anterior/Siguiente)
 * customId: history_prev_gameName_tagLine_page
 * customId: history_next_gameName_tagLine_page
 */
async function handleHistoryNavigation(interaction, parts) {
  await interaction.deferUpdate();

  // Parsear: history_next_DixDi_LAS_1
  const [, direction, gameName, tagLine, pageStr] = parts;
  const currentPage = parseInt(pageStr) || 0;
  const region = tagLine; // En el formato actual, tagLine contiene la región por error de diseño
  // Corregir: necesitamos pasar región correctamente

  // Por ahora, asumir LAS como default si hay problemas de parseo
  logger.info(`[Button] Historial ${direction}, página ${currentPage}`);

  // TODO: Implementar paginación real cuando tengamos más partidas
  await interaction.followUp({
    content: `📜 Navegación de historial (${direction}) - Página ${currentPage + 1}\n_Paginación completa pendiente de implementar._`,
    ephemeral: true
  });
}

/**
 * Construir embed de perfil (reutilizable)
 */
function buildProfileEmbed(profile) {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${profile.gameName}#${profile.tagLine}`,
      iconURL: profile.profileIconUrl
    })
    .setThumbnail(profile.profileIconUrl)
    .setColor(EMBED_COLORS.ERIS)
    .setTimestamp();

  embed.addFields(
    { name: '📊 Nivel', value: `**${profile.summonerLevel}**`, inline: true },
    { name: '🌎 Región', value: profile.region, inline: true },
    { name: '\u200B', value: '\u200B', inline: true }
  );

  // Rank
  if (profile.ranks.unavailable) {
    embed.addFields({
      name: '🏆 Ranked',
      value: '⚠️ _Rank no disponible (limitación API)_',
      inline: false
    });
  }

  // Campeones
  if (profile.topChampions && profile.topChampions.length > 0) {
    const champText = profile.topChampions.map((c, i) => {
      const medal = ['🥇', '🥈', '🥉'][i];
      const points = c.points >= 1000 ? `${(c.points / 1000).toFixed(0)}k` : c.points;
      return `${medal} **${c.championName}** - M${c.level} (${points})`;
    }).join('\n');

    embed.addFields({
      name: '⭐ Campeones Favoritos',
      value: champText,
      inline: false
    });
  }

  embed.setFooter({ 
    text: `Región: ${profile.region} | Parche ${profile.version}` 
  });

  return embed;
}

/**
 * Construir embed de historial (reutilizable)
 */
function buildHistoryEmbed(history) {
  const wins = history.matches.filter(m => m.win).length;
  const losses = history.matches.length - wins;
  const avgKDA = (history.matches.reduce((sum, m) => sum + parseFloat(m.kda), 0) / history.matches.length).toFixed(2);

  const embed = new EmbedBuilder()
    .setTitle(`📜 Historial de ${history.gameName}#${history.tagLine}`)
    .setDescription(`Últimas **${history.matches.length}** partidas | 📊 **${wins}W ${losses}L** | KDA: **${avgKDA}**`)
    .setColor(wins >= losses ? EMBED_COLORS.SUCCESS : EMBED_COLORS.ERROR)
    .setTimestamp();

  history.matches.forEach((match, index) => {
    const resultEmoji = match.win ? '🟢' : '🔴';
    const resultText = match.win ? 'Victoria' : 'Derrota';
    const posEmoji = getPositionEmoji(match.teamPosition);
    
    embed.addFields({
      name: `${index + 1}. ${match.championName} ${posEmoji} - ${resultEmoji} ${resultText}`,
      value: [
        `**${match.kills}/${match.deaths}/${match.assists}** (${match.kda} KDA)`,
        `${match.cs} CS (${match.csPerMin}/min) | 👁️ ${match.visionScore}`,
        `${match.queueName} | ${match.duration}min | ${match.timeAgo}`
      ].join('\n'),
      inline: false
    });
  });

  embed.setFooter({ text: `Región: ${history.region} | Parche ${history.version}` });

  return embed;
}

/**
 * Construir botones de historial
 */
function buildHistoryButtons(gameName, tagLine, region, page, matchCount) {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`history_prev_${gameName}_${tagLine}_${page}`)
        .setLabel('◀ Anterior')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(page === 0),
      new ButtonBuilder()
        .setCustomId(`history_next_${gameName}_${tagLine}_${page + 1}`)
        .setLabel('Siguiente ▶')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(matchCount < 5),
      new ButtonBuilder()
        .setCustomId(`perfil_${gameName}_${tagLine}_${region}`)
        .setLabel('Ver Perfil')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('👤')
    );
}

function getPositionEmoji(position) {
  const emojis = {
    'TOP': '🛡️', 'JUNGLE': '🌲', 'MIDDLE': '⚔️', 'MID': '⚔️',
    'BOTTOM': '🏹', 'ADC': '🏹', 'UTILITY': '💚', 'SUPPORT': '💚'
  };
  return emojis[position?.toUpperCase()] || '';
}
