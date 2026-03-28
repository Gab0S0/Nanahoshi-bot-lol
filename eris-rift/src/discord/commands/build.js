import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS, ROLES } from '../../shared/config/constants.js';
import { BuildService } from '../../core/services/BuildService.js';
import { logger } from '../../shared/logger.js';

const buildService = new BuildService();

export const data = new SlashCommandBuilder()
  .setName('build')
  .setDescription('Muestra la build recomendada para un campeón')
  .addStringOption(option =>
    option
      .setName('campeon')
      .setDescription('Nombre del campeón')
      .setRequired(true)
      .setAutocomplete(true)
  )
  .addStringOption(option =>
    option
      .setName('rol')
      .setDescription('Rol para la build')
      .setRequired(false)
      .addChoices(
        { name: '🛡️ Top', value: 'TOP' },
        { name: '🌲 Jungla', value: 'JUNGLE' },
        { name: '⚔️ Mid', value: 'MID' },
        { name: '🏹 ADC', value: 'ADC' },
        { name: '💚 Support', value: 'SUPPORT' }
      )
  )
  .addStringOption(option =>
    option
      .setName('vs')
      .setDescription('Campeón enemigo para adaptar la build')
      .setRequired(false)
      .setAutocomplete(true)
  );

export async function execute(interaction) {
  await interaction.deferReply();

  const campeon = interaction.options.getString('campeon');
  const rol = interaction.options.getString('rol');
  const vs = interaction.options.getString('vs');

  try {
    const build = await buildService.getBuild(campeon, rol, vs);
    const embed = buildBuildEmbed(build);
    const row = buildRoleButtons(build.champion.key, build.champion.role);

    await interaction.editReply({ embeds: [embed], components: [row] });

  } catch (error) {
    logger.error('Error en /build:', error);

    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription(error.message || 'No se pudo generar la build.')
      .setColor(EMBED_COLORS.ERROR)
      .addFields({
        name: '💡 Sugerencia',
        value: 'Verificá que el nombre del campeón esté correcto.'
      });

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

function buildBuildEmbed(build) {
  const roleInfo = ROLES[build.champion.role] || { name: build.champion.role, emoji: '⚔️' };
  
  // Color según tipo de daño
  const color = build.champion.damageType === 'AP' ? 0x9B59B6 : 0xE74C3C;

  // Descripción con contexto
  let description = `*${build.champion.title}*\n`;
  description += `📊 **${build.champion.damageType}** | ${build.champion.tags.join(', ')}`;
  
  if (build.vsChampion) {
    description += `\n⚔️ Build adaptada contra **${build.vsChampion}**`;
  }

  const embed = new EmbedBuilder()
    .setTitle(`🛠️ Build para ${build.champion.name} (${roleInfo.emoji} ${roleInfo.name})`)
    .setDescription(description)
    .setColor(color)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${build.version}/img/champion/${build.champion.key}.png`)
    .setTimestamp();

  // Item mítico
  embed.addFields({
    name: '🗡️ Item Principal',
    value: build.mythic?.name 
      ? `**${build.mythic.name}**\n${build.mythic.gold?.toLocaleString() || 0}g`
      : 'No definido',
    inline: true
  });

  // Botas
  embed.addFields({
    name: '👟 Botas',
    value: build.boots?.name 
      ? `**${build.boots.name}**\n${build.boots.gold?.toLocaleString() || 0}g`
      : 'No definidas',
    inline: true
  });

  // Espacio
  embed.addFields({ name: '\u200B', value: '\u200B', inline: true });

  // Core items
  const coreText = build.core
    .filter(item => item?.name)
    .map((item, i) => `${i + 1}. **${item.name}** (${item.gold?.toLocaleString() || 0}g)`)
    .join('\n') || 'No definidos';

  embed.addFields({
    name: '⚔️ Core Items',
    value: coreText,
    inline: false
  });

  // Situacionales
  const sitText = [
    `vs AP: **${build.situational.vsAP?.name || 'N/A'}**`,
    `vs AD: **${build.situational.vsAD?.name || 'N/A'}**`,
    `vs Tanks: **${build.situational.vsTank?.name || 'N/A'}**`,
    `vs Sustain: **${build.situational.vsSustain?.name || 'N/A'}**`
  ].join('\n');

  embed.addFields({
    name: '🛡️ Items Situacionales',
    value: sitText,
    inline: false
  });

  // Runas
  embed.addFields({
    name: '📜 Runas Recomendadas',
    value: `**${build.runes.primary}** (${build.runes.tree})`,
    inline: true
  });

  // Gold total
  embed.addFields({
    name: '💰 Gold Total',
    value: `**${build.totalGold.toLocaleString()}g**`,
    inline: true
  });

  // Playstyle
  embed.addFields({
    name: '🎮 Estilo de Juego',
    value: build.playstyle,
    inline: false
  });

  embed.setFooter({ text: `Datos de Data Dragon | Parche ${build.version}` });

  return embed;
}

function buildRoleButtons(champKey, currentRole) {
  const roles = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
  const emojis = { TOP: '🛡️', JUNGLE: '🌲', MID: '⚔️', ADC: '🏹', SUPPORT: '💚' };
  
  return new ActionRowBuilder()
    .addComponents(
      ...roles.map(role => 
        new ButtonBuilder()
          .setCustomId(`build_${champKey}_${role}`)
          .setLabel(role)
          .setEmoji(emojis[role])
          .setStyle(currentRole === role ? ButtonStyle.Primary : ButtonStyle.Secondary)
      )
    );
}
