import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';

export const data = new SlashCommandBuilder()
  .setName('cooldown')
  .setDescription('Muestra los cooldowns de las habilidades de un campeón')
  .addStringOption(option =>
    option
      .setName('campeon')
      .setDescription('Nombre del campeón')
      .setRequired(true)
      .setAutocomplete(true)
  )
  .addIntegerOption(option =>
    option
      .setName('cdr')
      .setDescription('Porcentaje de Reducción de Cooldown')
      .setRequired(false)
      .addChoices(
        { name: '0% CDR', value: 0 },
        { name: '10% CDR', value: 10 },
        { name: '20% CDR', value: 20 },
        { name: '30% CDR', value: 30 },
        { name: '40% CDR', value: 40 },
        { name: '45% CDR (Max)', value: 45 }
      )
  );

export async function execute(interaction) {
  await interaction.deferReply();

  const campeon = interaction.options.getString('campeon');
  const cdr = interaction.options.getInteger('cdr') || 0;

  // ═══════════════════════════════════════════════════════════
  // MOCK DATA - Será reemplazado con datos de Data Dragon
  // ═══════════════════════════════════════════════════════════
  const mockCooldowns = {
    name: campeon,
    spells: [
      { key: 'Q', name: 'Steel Tempest', cooldown: [5, 4.5, 4, 3.5, 3] },
      { key: 'W', name: 'Wind Wall', cooldown: [30, 27, 24, 21, 18] },
      { key: 'E', name: 'Sweeping Blade', cooldown: [0.5, 0.4, 0.3, 0.2, 0.1] },
      { key: 'R', name: 'Last Breath', cooldown: [80, 55, 30] }
    ]
  };

  // Aplicar CDR
  const applyCDR = (cd) => (cd * (1 - cdr / 100)).toFixed(1);

  const embed = new EmbedBuilder()
    .setTitle(`⏱️ Cooldowns de ${mockCooldowns.name}`)
    .setDescription(`CDR aplicado: **${cdr}%**`)
    .setColor(EMBED_COLORS.INFO)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/14.1.1/img/champion/${campeon}.png`)
    .setTimestamp();

  // Agregar cada habilidad
  mockCooldowns.spells.forEach(spell => {
    const isUlt = spell.key === 'R';
    const levels = isUlt ? [6, 11, 16] : [1, 2, 3, 4, 5];
    
    const baseCDs = spell.cooldown.map(cd => `${cd}s`).join('/');
    const reducedCDs = spell.cooldown.map(cd => `${applyCDR(cd)}s`).join('/');

    embed.addFields({
      name: `${spell.key} - ${spell.name}`,
      value: [
        `**Base:** ${baseCDs}`,
        cdr > 0 ? `**Con ${cdr}% CDR:** ${reducedCDs}` : '',
        isUlt ? `*(Niveles ${levels.join(', ')})*` : ''
      ].filter(Boolean).join('\n'),
      inline: true
    });
  });

  embed.setFooter({ text: `🔧 MOCK DATA | Parche 14.1` });

  // Botones para cambiar CDR
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`cooldown_${campeon}_0`)
        .setLabel('0%')
        .setStyle(cdr === 0 ? ButtonStyle.Primary : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`cooldown_${campeon}_20`)
        .setLabel('20%')
        .setStyle(cdr === 20 ? ButtonStyle.Primary : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`cooldown_${campeon}_40`)
        .setLabel('40%')
        .setStyle(cdr === 40 ? ButtonStyle.Primary : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`cooldown_${campeon}_45`)
        .setLabel('45%')
        .setStyle(cdr === 45 ? ButtonStyle.Primary : ButtonStyle.Secondary)
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}
