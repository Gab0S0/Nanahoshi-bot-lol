import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { REGION_CHOICES } from '../../shared/config/regions.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';
import { HistoryService } from '../../core/services/HistoryService.js';
import { PlayerNotFoundError, RateLimitError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

// Instancia del servicio
const historyService = new HistoryService();

export const data = new SlashCommandBuilder()
  .setName('historial')
  .setDescription('Muestra las últimas partidas de un jugador')
  .addStringOption(option =>
    option
      .setName('invocador')
      .setDescription('Riot ID del jugador (Nombre#TAG)')
      .setRequired(true)
  )
  .addIntegerOption(option =>
    option
      .setName('cantidad')
      .setDescription('Cantidad de partidas a mostrar (1-10)')
      .setRequired(false)
      .setMinValue(1)
      .setMaxValue(10)
  )
  .addStringOption(option =>
    option
      .setName('region')
      .setDescription('Región del servidor')
      .setRequired(false)
      .addChoices(...REGION_CHOICES.slice(0, 10))
  );

export async function execute(interaction) {
  await interaction.deferReply();

  const invocador = interaction.options.getString('invocador');
  const cantidad = interaction.options.getInteger('cantidad') || 5;
  const region = interaction.options.getString('region') || 'LAS';

  // Validar formato
  if (!invocador.includes('#')) {
    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Formato inválido')
      .setDescription('El formato correcto es: `Nombre#TAG`')
      .setColor(EMBED_COLORS.ERROR);
    
    return interaction.editReply({ embeds: [errorEmbed] });
  }

  const [gameName, tagLine] = invocador.split('#');

  try {
    // Obtener historial real de Riot API
    const history = await historyService.getHistory(gameName, tagLine, region, cantidad);

    if (history.matches.length === 0) {
      const noMatchesEmbed = new EmbedBuilder()
        .setTitle(`📜 Historial de ${history.gameName}`)
        .setDescription('No se encontraron partidas recientes.')
        .setColor(EMBED_COLORS.WARNING);
      
      return interaction.editReply({ embeds: [noMatchesEmbed] });
    }

    // Construir embed con datos reales
    const embed = buildHistoryEmbed(history, cantidad);

    // Botones de navegación
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`history_prev_${gameName}_${tagLine}_0`)
          .setLabel('◀ Anterior')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId(`history_next_${gameName}_${tagLine}_1`)
          .setLabel('Siguiente ▶')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(history.matches.length < cantidad),
        new ButtonBuilder()
          .setCustomId(`perfil_${gameName}_${tagLine}_${region}`)
          .setLabel('Ver Perfil')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('👤')
      );

    await interaction.editReply({ embeds: [embed], components: [row] });

  } catch (error) {
    logger.error('Error en /historial:', error);
    
    const errorEmbed = buildErrorEmbed(error, gameName, tagLine, region);
    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

/**
 * Construir embed de historial
 */
function buildHistoryEmbed(history, cantidad) {
  // Calcular estadísticas generales
  const wins = history.matches.filter(m => m.win).length;
  const losses = history.matches.length - wins;
  const avgKDA = (history.matches.reduce((sum, m) => sum + parseFloat(m.kda), 0) / history.matches.length).toFixed(2);

  const embed = new EmbedBuilder()
    .setTitle(`📜 Historial de ${history.gameName}#${history.tagLine}`)
    .setDescription([
      `Últimas **${history.matches.length}** partidas`,
      `📊 **${wins}W ${losses}L** | KDA promedio: **${avgKDA}**`
    ].join('\n'))
    .setColor(wins >= losses ? EMBED_COLORS.SUCCESS : EMBED_COLORS.ERROR)
    .setTimestamp();

  // Agregar cada partida
  history.matches.forEach((match, index) => {
    const resultEmoji = match.win ? '🟢' : '🔴';
    const resultText = match.win ? 'Victoria' : 'Derrota';
    
    // Posición/rol si está disponible
    const positionEmoji = getPositionEmoji(match.teamPosition);
    
    embed.addFields({
      name: `${index + 1}. ${match.championName} ${positionEmoji} - ${resultEmoji} ${resultText}`,
      value: [
        `**${match.kills}/${match.deaths}/${match.assists}** (${match.kda} KDA)`,
        `${match.cs} CS (${match.csPerMin}/min) | 👁️ ${match.visionScore}`,
        `${match.queueName} | ${match.duration}min | ${match.timeAgo}`
      ].join('\n'),
      inline: false
    });
  });

  embed.setFooter({ 
    text: `Región: ${history.region} | Parche ${history.version}` 
  });

  return embed;
}

/**
 * Obtener emoji de posición
 */
function getPositionEmoji(position) {
  const emojis = {
    'TOP': '🛡️',
    'JUNGLE': '🌲',
    'MIDDLE': '⚔️',
    'MID': '⚔️',
    'BOTTOM': '🏹',
    'ADC': '🏹',
    'UTILITY': '💚',
    'SUPPORT': '💚'
  };
  return emojis[position?.toUpperCase()] || '';
}

/**
 * Construir embed de error
 */
function buildErrorEmbed(error, gameName, tagLine, region) {
  if (error instanceof PlayerNotFoundError) {
    return new EmbedBuilder()
      .setTitle('🔍 Jugador no encontrado')
      .setDescription(`No encontré a **${gameName}#${tagLine}** en **${region}**.`)
      .setColor(EMBED_COLORS.WARNING)
      .addFields({
        name: '💡 Sugerencias',
        value: [
          '• Verificá que el nombre esté bien escrito',
          '• El formato correcto es: `Nombre#TAG`',
          '• Asegurate de usar la región correcta'
        ].join('\n')
      });
  }

  if (error instanceof RateLimitError) {
    return new EmbedBuilder()
      .setTitle('⏳ Demasiadas solicitudes')
      .setDescription('Estoy procesando muchas solicitudes. Intentá de nuevo en unos segundos.')
      .setColor(EMBED_COLORS.WARNING);
  }

  if (error instanceof ErisError) {
    return new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription(error.message)
      .setColor(EMBED_COLORS.ERROR)
      .setFooter({ text: `Código: ${error.code}` });
  }

  // Error genérico
  return new EmbedBuilder()
    .setTitle('❌ Error')
    .setDescription('Ocurrió un error al obtener el historial. Intentá de nuevo.')
    .setColor(EMBED_COLORS.ERROR)
    .setFooter({ text: error.message || 'Error desconocido' });
}
