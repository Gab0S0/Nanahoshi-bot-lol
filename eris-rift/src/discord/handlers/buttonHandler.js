import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { logger } from '../../shared/logger.js';
import { ProfileService } from '../../core/services/ProfileService.js';
import { HistoryService } from '../../core/services/HistoryService.js';
import { CooldownService } from '../../core/services/CooldownService.js';
import { BuildService } from '../../core/services/BuildService.js';
import { EMBED_COLORS, TIERS, ROLES } from '../../shared/config/constants.js';

const profileService = new ProfileService();
const historyService = new HistoryService();
const cooldownService = new CooldownService();
const buildService = new BuildService();

/**
 * Manejar interacciones de botones
 * 
 * Formatos de customId:
 *   historial_gameName_tagLine_region
 *   perfil_gameName_tagLine_region
 *   refresh_gameName_tagLine_region
 *   history_prev/next_gameName_tagLine_page
 *   cooldown_championKey
 *   cd_championKey_cdr
 *   build_championKey_role
 *   build_championKey_vs_enemyKey
 */
export async function handleButton(interaction) {
  const parts = interaction.customId.split('_');
  const action = parts[0];

  logger.info(`[Button] Acción: ${action}, CustomId: ${interaction.customId}`);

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

      case 'cooldown':
        await handleCooldown(interaction, parts);
        break;

      case 'cd':
        await handleCooldownWithCDR(interaction, parts);
        break;

      case 'build':
        await handleBuild(interaction, parts);
        break;

      default:
        logger.warn(`[Button] Acción no reconocida: ${action}`);
        await interaction.reply({ 
          content: `❌ Botón no reconocido: ${action}`, 
          ephemeral: true 
        });
    }
  } catch (error) {
    logger.error('[Button] Error:', error);
    await handleButtonError(interaction, error);
  }
}

// ═══════════════════════════════════════════════════════════════════
// PERFIL / HISTORIAL
// ═══════════════════════════════════════════════════════════════════

async function handleVerHistorial(interaction, parts) {
  await interaction.deferReply();
  const [, gameName, tagLine, region] = parts;

  if (!gameName || !tagLine || !region) {
    return interaction.editReply({ content: '❌ Parámetros inválidos.', ephemeral: true });
  }

  const history = await historyService.getHistory(gameName, tagLine, region, 5);
  const embed = buildHistoryEmbed(history);
  const row = buildHistoryButtons(gameName, tagLine, region, 0, history.matches.length);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

async function handleVerPerfil(interaction, parts) {
  await interaction.deferReply();
  const [, gameName, tagLine, region] = parts;

  if (!gameName || !tagLine || !region) {
    return interaction.editReply({ content: '❌ Parámetros inválidos.', ephemeral: true });
  }

  const profile = await profileService.getProfile(gameName, tagLine, region);
  const embed = buildProfileEmbed(profile);
  const row = buildProfileButtons(gameName, tagLine, region);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

async function handleRefresh(interaction, parts) {
  await interaction.deferUpdate();
  const [, gameName, tagLine, region] = parts;

  const profile = await profileService.getProfile(gameName, tagLine, region);
  const embed = buildProfileEmbed(profile);
  embed.setFooter({ text: `✅ Actualizado | Región: ${profile.region} | Parche ${profile.version}` });

  const row = buildProfileButtons(gameName, tagLine, region);
  await interaction.editReply({ embeds: [embed], components: [row] });
}

async function handleHistoryNavigation(interaction, parts) {
  await interaction.reply({
    content: '📜 Navegación de historial - Paginación pendiente de implementar.',
    ephemeral: true
  });
}

// ═══════════════════════════════════════════════════════════════════
// COOLDOWN
// ═══════════════════════════════════════════════════════════════════

async function handleCooldown(interaction, parts) {
  await interaction.deferReply();
  
  // cooldown_ChampionKey
  const champKey = parts.slice(1).join('_'); // Por si el nombre tiene _

  if (!champKey) {
    return interaction.editReply({ content: '❌ Campeón no especificado.', ephemeral: true });
  }

  const data = await cooldownService.getChampionCooldowns(champKey);
  const embed = buildCooldownEmbed(data, 0);
  const row = buildCDRButtons(data.key, 0);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

async function handleCooldownWithCDR(interaction, parts) {
  await interaction.deferUpdate();
  
  // cd_ChampionKey_cdr
  const cdr = parseInt(parts[parts.length - 1]) || 0;
  const champKey = parts.slice(1, -1).join('_');

  const data = await cooldownService.getChampionCooldowns(champKey);
  const embed = buildCooldownEmbed(data, cdr);
  const row = buildCDRButtons(data.key, cdr);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

// ═══════════════════════════════════════════════════════════════════
// BUILD
// ═══════════════════════════════════════════════════════════════════

async function handleBuild(interaction, parts) {
  await interaction.deferReply();
  
  // Formatos posibles:
  // build_ChampKey_ROLE
  // build_ChampKey_vs_EnemyKey
  
  const hasVs = parts.includes('vs');
  
  let champKey, role, vsChamp;
  
  if (hasVs) {
    // build_Yasuo_vs_Zed
    const vsIndex = parts.indexOf('vs');
    champKey = parts.slice(1, vsIndex).join('_');
    vsChamp = parts.slice(vsIndex + 1).join('_');
    role = null;
  } else {
    // build_Yasuo_MID
    const lastPart = parts[parts.length - 1];
    const roles = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
    
    if (roles.includes(lastPart)) {
      champKey = parts.slice(1, -1).join('_');
      role = lastPart;
    } else {
      champKey = parts.slice(1).join('_');
      role = null;
    }
  }

  if (!champKey) {
    return interaction.editReply({ content: '❌ Campeón no especificado.', ephemeral: true });
  }

  const build = await buildService.getBuild(champKey, role, vsChamp);
  const embed = buildBuildEmbed(build);
  const row = buildRoleButtons(build.champion.key, build.champion.role);

  await interaction.editReply({ embeds: [embed], components: [row] });
}

// ═══════════════════════════════════════════════════════════════════
// EMBED BUILDERS
// ═══════════════════════════════════════════════════════════════════

function buildProfileEmbed(profile) {
  const embed = new EmbedBuilder()
    .setAuthor({ name: `${profile.gameName}#${profile.tagLine}`, iconURL: profile.profileIconUrl })
    .setThumbnail(profile.profileIconUrl)
    .setColor(EMBED_COLORS.ERIS)
    .setTimestamp()
    .addFields(
      { name: '📊 Nivel', value: `**${profile.summonerLevel}**`, inline: true },
      { name: '🌎 Región', value: profile.region, inline: true },
      { name: '\u200B', value: '\u200B', inline: true }
    );

  if (profile.ranks.unavailable) {
    embed.addFields({
      name: '🏆 Ranked',
      value: '⚠️ _No disponible (limitación API)_',
      inline: false
    });
  }

  if (profile.topChampions?.length > 0) {
    const champText = profile.topChampions.map((c, i) => {
      const medal = ['🥇', '🥈', '🥉'][i];
      const points = c.points >= 1000 ? `${(c.points / 1000).toFixed(0)}k` : c.points;
      return `${medal} **${c.championName}** - M${c.level} (${points})`;
    }).join('\n');
    embed.addFields({ name: '⭐ Campeones Favoritos', value: champText, inline: false });
  }

  embed.setFooter({ text: `Región: ${profile.region} | Parche ${profile.version}` });
  return embed;
}

function buildHistoryEmbed(history) {
  const wins = history.matches.filter(m => m.win).length;
  const losses = history.matches.length - wins;
  const avgKDA = history.matches.length > 0 
    ? (history.matches.reduce((sum, m) => sum + parseFloat(m.kda), 0) / history.matches.length).toFixed(2)
    : '0.00';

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

function buildCooldownEmbed(data, cdr) {
  const embed = new EmbedBuilder()
    .setTitle(`⏱️ Cooldowns de ${data.name}`)
    .setDescription(`*${data.title}*\n\nCDR aplicado: **${cdr}%**`)
    .setColor(EMBED_COLORS.INFO)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${data.version}/img/champion/${data.key}.png`)
    .setTimestamp();

  if (data.passive) {
    embed.addFields({
      name: `🔮 Pasiva: ${data.passive.name}`,
      value: data.passive.description || 'Sin descripción',
      inline: false
    });
  }

  const keyEmoji = { Q: '🔵', W: '🟢', E: '🟡', R: '🔴' };

  data.spells.forEach(spell => {
    let cdDisplay = spell.cooldownDisplay;
    if (cdr > 0 && spell.cooldown.length > 0) {
      const reducedCDs = spell.cooldown.map(cd => (cd * (1 - cdr / 100)).toFixed(1));
      if (reducedCDs.every(cd => cd === reducedCDs[0])) {
        cdDisplay = `~~${spell.cooldownDisplay}~~ → **${reducedCDs[0]}s**`;
      } else {
        cdDisplay = `~~${spell.cooldownDisplay}~~ → **${reducedCDs.join('/')}s**`;
      }
    } else {
      cdDisplay = `**${spell.cooldownDisplay}**`;
    }

    embed.addFields({
      name: `${keyEmoji[spell.key]} ${spell.key} - ${spell.name}`,
      value: [
        `⏱️ CD: ${cdDisplay}`,
        `💧 Costo: ${spell.costDisplay}`,
        `📝 ${spell.description.substring(0, 80)}...`
      ].join('\n'),
      inline: true
    });
  });

  embed.setFooter({ text: `Data Dragon | Parche ${data.version}` });
  return embed;
}

function buildBuildEmbed(build) {
  const roleInfo = ROLES[build.champion.role] || { name: build.champion.role, emoji: '⚔️' };
  const color = build.champion.damageType === 'AP' ? 0x9B59B6 : 0xE74C3C;

  let description = `*${build.champion.title}*\n📊 **${build.champion.damageType}** | ${build.champion.tags.join(', ')}`;
  if (build.vsChampion) {
    description += `\n⚔️ Build adaptada contra **${build.vsChampion}**`;
  }

  const embed = new EmbedBuilder()
    .setTitle(`🛠️ Build para ${build.champion.name} (${roleInfo.emoji} ${roleInfo.name})`)
    .setDescription(description)
    .setColor(color)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${build.version}/img/champion/${build.champion.key}.png`)
    .setTimestamp();

  embed.addFields(
    {
      name: '🗡️ Item Principal',
      value: build.mythic?.name ? `**${build.mythic.name}**\n${build.mythic.gold?.toLocaleString() || 0}g` : 'N/A',
      inline: true
    },
    {
      name: '👟 Botas',
      value: build.boots?.name ? `**${build.boots.name}**\n${build.boots.gold?.toLocaleString() || 0}g` : 'N/A',
      inline: true
    },
    { name: '\u200B', value: '\u200B', inline: true }
  );

  const coreText = build.core.filter(item => item?.name)
    .map((item, i) => `${i + 1}. **${item.name}** (${item.gold?.toLocaleString() || 0}g)`)
    .join('\n') || 'N/A';
  embed.addFields({ name: '⚔️ Core Items', value: coreText, inline: false });

  const sitText = [
    `vs AP: **${build.situational.vsAP?.name || 'N/A'}**`,
    `vs AD: **${build.situational.vsAD?.name || 'N/A'}**`,
    `vs Tanks: **${build.situational.vsTank?.name || 'N/A'}**`,
    `vs Sustain: **${build.situational.vsSustain?.name || 'N/A'}**`
  ].join('\n');
  embed.addFields({ name: '🛡️ Items Situacionales', value: sitText, inline: false });

  embed.addFields(
    { name: '📜 Runas', value: `**${build.runes.primary}** (${build.runes.tree})`, inline: true },
    { name: '💰 Gold Total', value: `**${build.totalGold.toLocaleString()}g**`, inline: true }
  );

  embed.addFields({ name: '🎮 Estilo de Juego', value: build.playstyle, inline: false });
  embed.setFooter({ text: `Data Dragon | Parche ${build.version}` });

  return embed;
}

// ═══════════════════════════════════════════════════════════════════
// BUTTON BUILDERS
// ═══════════════════════════════════════════════════════════════════

function buildProfileButtons(gameName, tagLine, region) {
  return new ActionRowBuilder()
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
}

function buildHistoryButtons(gameName, tagLine, region, page, matchCount) {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`history_prev_${gameName}_${tagLine}_${page}`)
        .setLabel('◀')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(page === 0),
      new ButtonBuilder()
        .setCustomId(`history_next_${gameName}_${tagLine}_${page + 1}`)
        .setLabel('▶')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(matchCount < 5),
      new ButtonBuilder()
        .setCustomId(`perfil_${gameName}_${tagLine}_${region}`)
        .setLabel('Ver Perfil')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('👤')
    );
}

function buildCDRButtons(champKey, currentCDR) {
  return new ActionRowBuilder()
    .addComponents(
      ...[0, 20, 40, 45].map(cdr => 
        new ButtonBuilder()
          .setCustomId(`cd_${champKey}_${cdr}`)
          .setLabel(`${cdr}%`)
          .setStyle(currentCDR === cdr ? ButtonStyle.Primary : ButtonStyle.Secondary)
      )
    );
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

// ═══════════════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════════════

function getPositionEmoji(position) {
  const emojis = {
    'TOP': '🛡️', 'JUNGLE': '🌲', 'MIDDLE': '⚔️', 'MID': '⚔️',
    'BOTTOM': '🏹', 'ADC': '🏹', 'UTILITY': '💚', 'SUPPORT': '💚'
  };
  return emojis[position?.toUpperCase()] || '';
}

async function handleButtonError(interaction, error) {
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
