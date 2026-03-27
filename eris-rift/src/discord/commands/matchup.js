import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';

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

  // ═══════════════════════════════════════════════════════════
  // MOCK DATA - Será reemplazado con datos de Data Dragon
  // ═══════════════════════════════════════════════════════════
  const mockMatchup = {
    tu_campeon: {
      name: tuCampeon,
      hp: 580,
      ad: 60,
      armor: 35,
      mr: 32,
      range: 175,
      type: 'Melee'
    },
    enemigo: {
      name: enemigo,
      hp: 520,
      ad: 55,
      armor: 28,
      mr: 30,
      range: 550,
      type: 'Ranged'
    },
    verdict: 'SKILL', // FAVORABLE, SKILL, DESFAVORABLE
    tips: [
      'Esperá nivel 2 para tradear',
      'Cuidado con su poke a distancia',
      'Tu all-in es más fuerte nivel 6'
    ]
  };

  // Determinar color y emoji según veredicto
  const verdictConfig = {
    FAVORABLE: { color: 0x4CAF50, emoji: '🟢', text: 'Favorable' },
    SKILL: { color: 0xFFC107, emoji: '🟡', text: 'Skill Matchup' },
    DESFAVORABLE: { color: 0xF44336, emoji: '🔴', text: 'Desfavorable' }
  };
  const v = verdictConfig[mockMatchup.verdict];

  // Función para comparar stats
  const compare = (a, b) => {
    if (a > b) return '🟢';
    if (a < b) return '🔴';
    return '🟡';
  };

  const embed = new EmbedBuilder()
    .setTitle(`⚔️ ${mockMatchup.tu_campeon.name} vs ${mockMatchup.enemigo.name}`)
    .setColor(v.color)
    .addFields(
      {
        name: `${v.emoji} Veredicto`,
        value: `**${v.text}**`,
        inline: false
      },
      {
        name: '📊 Stats Nivel 1',
        value: [
          `HP: **${mockMatchup.tu_campeon.hp}** vs ${mockMatchup.enemigo.hp} ${compare(mockMatchup.tu_campeon.hp, mockMatchup.enemigo.hp)}`,
          `AD: **${mockMatchup.tu_campeon.ad}** vs ${mockMatchup.enemigo.ad} ${compare(mockMatchup.tu_campeon.ad, mockMatchup.enemigo.ad)}`,
          `Armor: **${mockMatchup.tu_campeon.armor}** vs ${mockMatchup.enemigo.armor} ${compare(mockMatchup.tu_campeon.armor, mockMatchup.enemigo.armor)}`,
          `MR: **${mockMatchup.tu_campeon.mr}** vs ${mockMatchup.enemigo.mr} ${compare(mockMatchup.tu_campeon.mr, mockMatchup.enemigo.mr)}`,
        ].join('\n'),
        inline: true
      },
      {
        name: '🎯 Tipo',
        value: [
          `${mockMatchup.tu_campeon.type} (${mockMatchup.tu_campeon.range})`,
          `vs`,
          `${mockMatchup.enemigo.type} (${mockMatchup.enemigo.range})`
        ].join('\n'),
        inline: true
      },
      {
        name: '💡 Tips',
        value: mockMatchup.tips.map(t => `• ${t}`).join('\n'),
        inline: false
      }
    )
    .setFooter({ text: '🔧 MOCK DATA | Datos base de Data Dragon' })
    .setTimestamp();

  // Botones
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`cooldown_${enemigo}`)
        .setLabel(`Cooldowns de ${enemigo}`)
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('⏱️'),
      new ButtonBuilder()
        .setCustomId(`build_${tuCampeon}_vs_${enemigo}`)
        .setLabel('Build Recomendada')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🛠️')
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}
