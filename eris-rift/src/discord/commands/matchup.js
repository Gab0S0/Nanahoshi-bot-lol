import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';
import { MatchupService } from '../../core/services/MatchupService.js';
import { logger } from '../../shared/logger.js';

const matchupService = new MatchupService();

export const data = new SlashCommandBuilder()
  .setName('matchup')
  .setDescription('Analiza el enfrentamiento entre dos campeones')
  .addStringOption(option =>
    option
      .setName('tu_campeon')
      .setDescription('El campeón que vas a jugar')
      .setRequired(true)
      .setAutocomplete(true)
  )
  .addStringOption(option =>
    option
      .setName('enemigo')
      .setDescription('El campeón enemigo')
      .setRequired(true)
      .setAutocomplete(true)
  );

export async function execute(interaction) {
  await interaction.deferReply();

  const tuCampeon = interaction.options.getString('tu_campeon');
  const enemigo = interaction.options.getString('enemigo');

  // Validar que no sea el mismo campeón
  if (tuCampeon.toLowerCase() === enemigo.toLowerCase()) {
    const errorEmbed = new EmbedBuilder()
      .setTitle('🤔 Mismo campeón')
      .setDescription('No podés hacer matchup contra vos mismo.')
      .setColor(EMBED_COLORS.WARNING);
    
    return interaction.editReply({ embeds: [errorEmbed] });
  }

  try {
    // Obtener análisis real de Data Dragon
    const analysis = await matchupService.analyzeMatchup(tuCampeon, enemigo);

    const embed = buildMatchupEmbed(analysis);
    const row = buildMatchupButtons(analysis);

    await interaction.editReply({ embeds: [embed], components: [row] });

  } catch (error) {
    logger.error('Error en /matchup:', error);

    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription(error.message || 'No se pudo analizar el matchup.')
      .setColor(EMBED_COLORS.ERROR)
      .addFields({
        name: '💡 Sugerencia',
        value: 'Verificá que los nombres de los campeones estén correctos.'
      });

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

function buildMatchupEmbed(analysis) {
  const c1 = analysis.champion1;
  const c2 = analysis.champion2;
  const comp = analysis.statsComparison;

  // Colores por veredicto
  const verdictConfig = {
    FAVORABLE: { color: 0x4CAF50, emoji: '🟢', text: 'Favorable para ti' },
    SKILL: { color: 0xFFC107, emoji: '🟡', text: 'Skill Matchup' },
    DESFAVORABLE: { color: 0xF44336, emoji: '🔴', text: 'Desfavorable' }
  };
  const v = verdictConfig[analysis.verdict];

  // Función para comparar y mostrar emoji
  const cmp = (stat) => {
    if (stat.winner === 1) return '🟢';
    if (stat.winner === 2) return '🔴';
    return '🟡';
  };

  const embed = new EmbedBuilder()
    .setTitle(`⚔️ ${c1.name} vs ${c2.name}`)
    .setDescription(`*${c1.title}* vs *${c2.title}*`)
    .setColor(v.color)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${analysis.version}/img/champion/${c1.name.replace(/[^a-zA-Z]/g, '')}.png`)
    .addFields(
      {
        name: `${v.emoji} Veredicto`,
        value: `**${v.text}**`,
        inline: false
      },
      {
        name: `📊 Stats Base (${c1.name})`,
        value: [
          `HP: **${c1.stats.hp}** vs ${c2.stats.hp} ${cmp(comp.hp)}`,
          `AD: **${c1.stats.ad}** vs ${c2.stats.ad} ${cmp(comp.ad)}`,
          `Armor: **${c1.stats.armor}** vs ${c2.stats.armor} ${cmp(comp.armor)}`,
          `MR: **${c1.stats.mr}** vs ${c2.stats.mr} ${cmp(comp.mr)}`
        ].join('\n'),
        inline: true
      },
      {
        name: '🎯 Tipo de Combate',
        value: [
          `**${c1.name}**: ${c1.type} (${c1.stats.range})`,
          `**${c2.name}**: ${c2.type} (${c2.stats.range})`,
          '',
          `Daño: ${c1.damageType} vs ${c2.damageType}`
        ].join('\n'),
        inline: true
      },
      {
        name: '🏃 Movilidad',
        value: [
          `**${c1.name}**: ${c1.stats.ms} MS`,
          `**${c2.name}**: ${c2.stats.ms} MS`
        ].join('\n'),
        inline: true
      },
      {
        name: '💡 Tips',
        value: analysis.tips.map(t => `• ${t}`).join('\n'),
        inline: false
      },
      {
        name: '🏷️ Roles',
        value: `**${c1.name}**: ${c1.tags.join(', ')}\n**${c2.name}**: ${c2.tags.join(', ')}`,
        inline: false
      }
    )
    .setFooter({ text: `Datos de Data Dragon | Parche ${analysis.version}` })
    .setTimestamp();

  return embed;
}

function buildMatchupButtons(analysis) {
  const c1Key = analysis.champion1.name.replace(/[^a-zA-Z]/g, '');
  const c2Key = analysis.champion2.name.replace(/[^a-zA-Z]/g, '');

  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`cooldown_${c2Key}`)
        .setLabel(`Cooldowns ${analysis.champion2.name}`)
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('⏱️'),
      new ButtonBuilder()
        .setCustomId(`build_${c1Key}_vs_${c2Key}`)
        .setLabel('Build vs Este Matchup')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🛠️')
    );
}
