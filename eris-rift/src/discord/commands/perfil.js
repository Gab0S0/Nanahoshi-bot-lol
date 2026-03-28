import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { REGION_CHOICES } from '../../shared/config/regions.js';
import { EMBED_COLORS, TIERS } from '../../shared/config/constants.js';
import { ProfileService } from '../../core/services/ProfileService.js';
import { PlayerNotFoundError, RateLimitError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

// Instancia del servicio
const profileService = new ProfileService();

export const data = new SlashCommandBuilder()
  .setName('perfil')
  .setDescription('Muestra el perfil completo de un jugador')
  .addStringOption(option =>
    option
      .setName('invocador')
      .setDescription('Riot ID del jugador (Nombre#TAG)')
      .setRequired(true)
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
  const region = interaction.options.getString('region') || 'LAS';

  // Validar formato Riot ID
  if (!invocador.includes('#')) {
    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Formato inválido')
      .setDescription('El formato correcto es: `Nombre#TAG`\nEjemplo: `Faker#KR1`')
      .setColor(EMBED_COLORS.ERROR);
    
    return interaction.editReply({ embeds: [errorEmbed] });
  }

  const [gameName, tagLine] = invocador.split('#');

  try {
    // Obtener perfil real de Riot API
    const profile = await profileService.getProfile(gameName, tagLine, region);

    // Construir embed con datos reales
    const embed = buildProfileEmbed(profile, region);

    // Botones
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

  } catch (error) {
    logger.error('Error en /perfil:', error);
    
    const errorEmbed = buildErrorEmbed(error, gameName, tagLine, region);
    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

/**
 * Construir embed de perfil
 */
function buildProfileEmbed(profile, region) {
  const soloq = profile.ranks.soloq;
  const flex = profile.ranks.flex;

  // Determinar tier principal (SoloQ > Flex > Unranked)
  const mainRank = soloq || flex;
  const tierInfo = mainRank ? (TIERS[mainRank.tier] || TIERS.IRON) : null;

  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${profile.gameName}#${profile.tagLine}`,
      iconURL: profile.profileIconUrl
    })
    .setThumbnail(profile.profileIconUrl)
    .setTimestamp();

  // Título según rango
  if (mainRank) {
    embed.setTitle(`${tierInfo.emoji} ${tierInfo.name} ${mainRank.rank}`);
    embed.setColor(tierInfo.color);
  } else {
    embed.setTitle('🎮 Sin clasificar');
    embed.setColor(EMBED_COLORS.NEUTRAL);
  }

  // Campo de nivel
  embed.addFields({
    name: '📊 Nivel',
    value: `${profile.summonerLevel}`,
    inline: true
  });

  // Campo de SoloQ
  if (soloq) {
    embed.addFields({
      name: '🏆 Solo/Duo',
      value: `${TIERS[soloq.tier]?.emoji || ''} ${soloq.tier} ${soloq.rank}\n${soloq.lp} LP`,
      inline: true
    });
    embed.addFields({
      name: '📈 Winrate SoloQ',
      value: `${soloq.winrate}%\n(${soloq.wins}W ${soloq.losses}L)`,
      inline: true
    });
  } else {
    embed.addFields({
      name: '🏆 Solo/Duo',
      value: 'Sin clasificar',
      inline: true
    });
    embed.addFields({
      name: '\u200B',
      value: '\u200B',
      inline: true
    });
  }

  // Campo de Flex (si existe)
  if (flex) {
    embed.addFields({
      name: '👥 Flexible',
      value: `${TIERS[flex.tier]?.emoji || ''} ${flex.tier} ${flex.rank} | ${flex.lp} LP | ${flex.winrate}%`,
      inline: false
    });
  }

  // Campeones favoritos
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

  // Indicadores especiales
  if (mainRank?.hotStreak) {
    embed.addFields({
      name: '🔥 Racha',
      value: '¡En racha de victorias!',
      inline: true
    });
  }

  embed.setFooter({ 
    text: `Región: ${region} | Parche ${profile.version}` 
  });

  return embed;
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
          '• Asegurate de usar la región correcta',
          '• El tag es sensible a mayúsculas/minúsculas'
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
    .setDescription('Ocurrió un error al obtener el perfil. Intentá de nuevo.')
    .setColor(EMBED_COLORS.ERROR)
    .setFooter({ text: error.message || 'Error desconocido' });
}
