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

  // Nivel
  embed.addFields({
    name: '📊 Nivel',
    value: `**${profile.summonerLevel}**`,
    inline: true
  });

  // Región
  embed.addFields({
    name: '🌎 Región',
    value: profile.region,
    inline: true
  });

  // Espacio
  embed.addFields({
    name: '\u200B',
    value: '\u200B',
    inline: true
  });

  // Rank - mostrar mensaje si no está disponible
  if (profile.ranks.unavailable) {
    embed.addFields({
      name: '🏆 Ranked',
      value: [
        '⚠️ **Rank no disponible**',
        '_Limitación temporal de Riot API_',
        '_El endpoint no proporciona el ID necesario_'
      ].join('\n'),
      inline: false
    });
  } else {
    // Si en el futuro se arregla, mostrar ranks
    if (profile.ranks.soloq) {
      const soloq = profile.ranks.soloq;
      const tierInfo = TIERS[soloq.tier] || TIERS.IRON;
      embed.addFields({
        name: '🏆 Solo/Duo',
        value: `${tierInfo.emoji} ${tierInfo.name} ${soloq.rank}\n${soloq.lp} LP | ${soloq.winrate}%`,
        inline: true
      });
    }
    if (profile.ranks.flex) {
      const flex = profile.ranks.flex;
      const tierInfo = TIERS[flex.tier] || TIERS.IRON;
      embed.addFields({
        name: '👥 Flex',
        value: `${tierInfo.emoji} ${tierInfo.name} ${flex.rank}\n${flex.lp} LP`,
        inline: true
      });
    }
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

  embed.setFooter({ 
    text: `Región: ${profile.region} | Parche ${profile.version}` 
  });

  return embed;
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
