import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { REGION_CHOICES } from '../../shared/config/regions.js';
import { EMBED_COLORS, TIERS } from '../../shared/config/constants.js';
import { ProfileService } from '../../core/services/ProfileService.js';
import { PlayerNotFoundError, RateLimitError, ErisError } from '../../shared/errors/index.js';
import { logger } from '../../shared/logger.js';

const profileService = new ProfileService();

export const data = new SlashCommandBuilder()
  .setName('perfil')
  .setDescription('Muestra el perfil de un jugador')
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

  } catch (error) {
    logger.error('Error en /perfil:', error);
    const errorEmbed = buildErrorEmbed(error, gameName, tagLine, region);
    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

function buildProfileEmbed(profile) {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${profile.gameName}#${profile.tagLine}`,
      iconURL: profile.profileIconUrl
    })
    .setThumbnail(profile.profileIconUrl)
    .setColor(EMBED_COLORS.ERIS)
    .setTimestamp();

  // Nivel y Region
  embed.addFields(
    { name: 'Nivel', value: `**${profile.summonerLevel}**`, inline: true },
    { name: 'Region', value: profile.region, inline: true },
    { name: '\u200B', value: '\u200B', inline: true }
  );

  // Rank
  if (profile.ranks.unavailable) {
    embed.addFields({
      name: 'Ranked',
      value: 'Rank no disponible temporalmente',
      inline: false
    });
  } else {
    const hasAnyRank = profile.ranks.soloq || profile.ranks.flex;

    if (profile.ranks.soloq) {
      const s = profile.ranks.soloq;
      const tierInfo = TIERS[s.tier] || { name: s.tier, emoji: '>' };
      const winrateBar = buildWinrateBar(s.winrate);
      embed.addFields({
        name: `${tierInfo.emoji} Solo/Duo`,
        value: [
          `**${tierInfo.name} ${s.rank}** — ${s.lp} LP`,
          `${s.wins}W ${s.losses}L (${s.winrate}%)`,
          winrateBar
        ].join('\n'),
        inline: true
      });
    }

    if (profile.ranks.flex) {
      const f = profile.ranks.flex;
      const tierInfo = TIERS[f.tier] || { name: f.tier, emoji: '>' };
      embed.addFields({
        name: `${tierInfo.emoji} Flex`,
        value: [
          `**${tierInfo.name} ${f.rank}** — ${f.lp} LP`,
          `${f.wins}W ${f.losses}L (${f.winrate}%)`
        ].join('\n'),
        inline: true
      });
    }

    if (!hasAnyRank) {
      embed.addFields({
        name: 'Ranked',
        value: 'Sin clasificar esta temporada',
        inline: false
      });
    }
  }

  // Campeones favoritos
  if (profile.topChampions && profile.topChampions.length > 0) {
    const champText = profile.topChampions.map((c, i) => {
      const medal = ['🥇', '🥈', '🥉'][i];
      const points = c.points >= 1000 ? `${(c.points / 1000).toFixed(0)}k` : c.points;
      return `${medal} **${c.championName}** — M${c.level} (${points})`;
    }).join('\n');

    embed.addFields({
      name: 'Campeones Favoritos',
      value: champText,
      inline: false
    });
  }

  embed.setFooter({
    text: `${profile.region} | Parche ${profile.version}`
  });

  return embed;
}

/**
 * Barra visual de winrate
 */
function buildWinrateBar(winrate) {
  const filled = Math.round(winrate / 10);
  const empty = 10 - filled;
  return '`' + '■'.repeat(filled) + '□'.repeat(empty) + '`';
}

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
          '• El TAG es sensible a mayúsculas',
          '• Asegurate de usar la región correcta'
        ].join('\n')
      });
  }

  if (error instanceof RateLimitError) {
    return new EmbedBuilder()
      .setTitle('⏳ Demasiadas solicitudes')
      .setDescription('Intentá de nuevo en unos segundos.')
      .setColor(EMBED_COLORS.WARNING);
  }

  if (error instanceof ErisError) {
    return new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription(error.message)
      .setColor(EMBED_COLORS.ERROR)
      .setFooter({ text: `Código: ${error.code}` });
  }

  return new EmbedBuilder()
    .setTitle('❌ Error')
    .setDescription('Ocurrió un error inesperado.')
    .setColor(EMBED_COLORS.ERROR)
    .setFooter({ text: error.message || 'Error desconocido' });
}
