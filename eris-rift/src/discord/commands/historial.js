import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { REGION_CHOICES } from '../../shared/config/regions.js';
import { EMBED_COLORS, QUEUE_IDS } from '../../shared/config/constants.js';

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

  // ═══════════════════════════════════════════════════════════
  // MOCK DATA - Será reemplazado con datos reales de Riot API
  // ═══════════════════════════════════════════════════════════
  const mockMatches = [
    { champion: 'Yasuo', win: true, kills: 12, deaths: 4, assists: 8, cs: 245, duration: 32, queue: 420, timeAgo: '2h' },
    { champion: 'Lee Sin', win: false, kills: 5, deaths: 7, assists: 12, cs: 156, duration: 28, queue: 420, timeAgo: '4h' },
    { champion: 'Thresh', win: true, kills: 1, deaths: 3, assists: 24, cs: 32, duration: 35, queue: 440, timeAgo: '6h' },
    { champion: 'Zed', win: true, kills: 15, deaths: 2, assists: 6, cs: 287, duration: 25, queue: 420, timeAgo: '1d' },
    { champion: 'Jinx', win: false, kills: 8, deaths: 9, assists: 5, cs: 312, duration: 41, queue: 420, timeAgo: '1d' },
  ].slice(0, cantidad);

  // Construir embed
  const embed = new EmbedBuilder()
    .setTitle(`📜 Historial de ${gameName}`)
    .setDescription(`Mostrando últimas **${cantidad}** partidas`)
    .setColor(EMBED_COLORS.ERIS)
    .setTimestamp();

  // Agregar cada partida como field
  mockMatches.forEach((match, index) => {
    const result = match.win ? '🟢 Victoria' : '🔴 Derrota';
    const kda = ((match.kills + match.assists) / Math.max(match.deaths, 1)).toFixed(2);
    const csPerMin = (match.cs / match.duration).toFixed(1);
    const queueName = QUEUE_IDS[match.queue] || 'Normal';

    embed.addFields({
      name: `${index + 1}. ${match.champion} - ${result}`,
      value: [
        `**${match.kills}/${match.deaths}/${match.assists}** (${kda} KDA)`,
        `${match.cs} CS (${csPerMin}/min) | ${match.duration}min`,
        `${queueName} | hace ${match.timeAgo}`
      ].join('\n'),
      inline: false
    });
  });

  embed.setFooter({ text: `🔧 MOCK DATA | Región: ${region} | Página 1` });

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
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`match_detail_mock123`)
        .setLabel('Ver Partida 1')
        .setStyle(ButtonStyle.Primary)
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}
