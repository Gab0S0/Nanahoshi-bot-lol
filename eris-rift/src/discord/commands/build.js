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
        { name: 'Top', value: 'TOP' },
        { name: 'Jungla', value: 'JUNGLE' },
        { name: 'Mid', value: 'MID' },
        { name: 'ADC', value: 'ADC' },
        { name: 'Support', value: 'SUPPORT' }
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
    const embed = createBuildEmbed(build);
    const row = createRoleButtons(build.champion.key, build.champion.role);

    await interaction.editReply({ embeds: [embed], components: [row] });

  } catch (error) {
    logger.error('Error en /build:', error);

    const errorEmbed = new EmbedBuilder()
      .setTitle('Error')
      .setDescription(error.message || 'No se pudo generar la build.')
      .setColor(EMBED_COLORS.ERROR)
      .addFields({
        name: 'Sugerencia',
        value: 'Verifica que el nombre del campeón esté correcto.'
      });

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

// ═══════════════════════════════════════════════════════════════
// Embed Builder - Exportado para uso en buttonHandler
// ═══════════════════════════════════════════════════════════════

export function createBuildEmbed(build) {
  const roleInfo = ROLES[build.champion.role] || { name: build.champion.role, emoji: '>' };
  const color = build.champion.damageType === 'AP' ? 0x9B59B6 : 0xE74C3C;
  const sourceTag = build.source === 'curated' ? 'Build curada' : 'Build arquetipo';

  let desc = `*${build.champion.title}*\n`;
  desc += `**${build.champion.damageType}** | ${build.champion.tags.join(', ')}\n`;
  desc += `${sourceTag}`;
  if (build.vsChampion) {
    desc += ` | Adaptada vs **${build.vsChampion}**`;
  }

  const embed = new EmbedBuilder()
    .setTitle(`Build: ${build.champion.name} (${roleInfo.emoji} ${roleInfo.name})`)
    .setDescription(desc)
    .setColor(color)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${build.version}/img/champion/${build.champion.key}.png`)
    .setTimestamp();

  // --- Core Build ---
  const coreLines = build.core.map((item, i) => {
    const gold = item.gold ? ` — ${item.gold.toLocaleString()}g` : '';
    const warn = !item.found ? ' [?]' : '';
    return `**${i + 1}.** ${item.name}${gold}${warn}`;
  });
  embed.addFields({ name: 'Core Build', value: coreLines.join('\n') || 'N/A', inline: false });

  // --- Botas ---
  const bootsGold = build.boots?.gold ? ` — ${build.boots.gold.toLocaleString()}g` : '';
  const bootsWarn = build.boots && !build.boots.found ? ' [?]' : '';
  embed.addFields({
    name: 'Botas',
    value: `**${build.boots?.name || 'N/A'}**${bootsGold}${bootsWarn}`,
    inline: true
  });

  // --- Gold Total ---
  embed.addFields({
    name: 'Gold Total',
    value: `**${build.totalGold.toLocaleString()}g**`,
    inline: true
  });

  embed.addFields({ name: '\u200B', value: '\u200B', inline: true });

  // --- Situacionales ---
  const sitLines = [];

  const vsTank = build.situational?.vsTank;
  if (vsTank) {
    const g = vsTank.gold ? ` — ${vsTank.gold.toLocaleString()}g` : '';
    sitLines.push(`vs Tanque: **${vsTank.name}**${g}`);
  }

  const vsBurst = build.situational?.vsBurst;
  if (vsBurst) {
    const g = vsBurst.gold ? ` — ${vsBurst.gold.toLocaleString()}g` : '';
    sitLines.push(`vs Burst: **${vsBurst.name}**${g}`);
  }

  const vsAP = build.situational?.vsAP;
  if (vsAP && vsAP.name !== vsBurst?.name) {
    sitLines.push(`vs AP: ${vsAP.name}`);
  }

  const vsAD = build.situational?.vsAD;
  if (vsAD && vsAD.name !== vsTank?.name) {
    sitLines.push(`vs AD: ${vsAD.name}`);
  }

  embed.addFields({
    name: 'Situacionales',
    value: sitLines.join('\n') || 'N/A',
    inline: false
  });

  // --- Runas ---
  embed.addFields({
    name: 'Runas',
    value: `**${build.runes.keystone}** (${build.runes.tree})`,
    inline: true
  });

  // --- Estilo de Juego ---
  embed.addFields({
    name: 'Estilo de Juego',
    value: build.playstyle,
    inline: false
  });

  embed.setFooter({ text: `Parche ${build.version} | ${sourceTag}` });

  return embed;
}

export function createRoleButtons(champKey, currentRole) {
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
