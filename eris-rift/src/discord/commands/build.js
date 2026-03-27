import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS, ROLES } from '../../shared/config/constants.js';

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
  const rol = interaction.options.getString('rol') || 'MID';
  const vs = interaction.options.getString('vs');

  const roleInfo = ROLES[rol] || ROLES.MID;

  // ═══════════════════════════════════════════════════════════
  // MOCK DATA - Será reemplazado con datos de Data Dragon + builds
  // ═══════════════════════════════════════════════════════════
  const mockBuild = {
    champion: campeon,
    role: rol,
    vs: vs,
    totalGold: 15400,
    mythic: { name: 'Kraken Slayer', gold: 3400 },
    boots: { name: 'Berserker Greaves', gold: 1100 },
    core: [
      { name: 'Infinity Edge', gold: 3400 },
      { name: 'Phantom Dancer', gold: 2600 },
      { name: 'Lord Dominik\'s Regards', gold: 3000 }
    ],
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Guardian Angel',
      vsTanks: 'Blade of the Ruined King'
    },
    runes: {
      primary: { keystone: 'Lethal Tempo', tree: 'Precision' },
      secondary: { tree: 'Domination' }
    }
  };

  // Construir descripción
  let description = '';
  if (vs) {
    description = `Build adaptada contra **${vs}**\n`;
  }
  description += `Gold total estimado: **${mockBuild.totalGold.toLocaleString()}g**`;

  const embed = new EmbedBuilder()
    .setTitle(`🛠️ Build para ${mockBuild.champion} (${roleInfo.emoji} ${roleInfo.name})`)
    .setDescription(description)
    .setColor(EMBED_COLORS.ERIS)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/14.1.1/img/champion/${campeon}.png`)
    .addFields(
      {
        name: '🗡️ Mítico',
        value: `**${mockBuild.mythic.name}**\n${mockBuild.mythic.gold}g`,
        inline: true
      },
      {
        name: '👟 Botas',
        value: `**${mockBuild.boots.name}**\n${mockBuild.boots.gold}g`,
        inline: true
      },
      {
        name: '\u200B', // Espacio en blanco
        value: '\u200B',
        inline: true
      },
      {
        name: '⚔️ Core Items',
        value: mockBuild.core.map((item, i) => 
          `${i + 1}. **${item.name}** (${item.gold}g)`
        ).join('\n'),
        inline: false
      },
      {
        name: '🛡️ Situacionales',
        value: [
          `vs AP: **${mockBuild.situational.vsAP}**`,
          `vs AD: **${mockBuild.situational.vsAD}**`,
          `vs Tanks: **${mockBuild.situational.vsTanks}**`
        ].join('\n'),
        inline: false
      },
      {
        name: '📜 Runas',
        value: [
          `**${mockBuild.runes.primary.keystone}** (${mockBuild.runes.primary.tree})`,
          `Secundario: ${mockBuild.runes.secondary.tree}`
        ].join('\n'),
        inline: false
      }
    )
    .setFooter({ text: `🔧 MOCK DATA | Parche 14.1` })
    .setTimestamp();

  // Botones para cambiar rol
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`build_${campeon}_TOP`)
        .setLabel('TOP')
        .setStyle(rol === 'TOP' ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('🛡️'),
      new ButtonBuilder()
        .setCustomId(`build_${campeon}_JUNGLE`)
        .setLabel('JG')
        .setStyle(rol === 'JUNGLE' ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('🌲'),
      new ButtonBuilder()
        .setCustomId(`build_${campeon}_MID`)
        .setLabel('MID')
        .setStyle(rol === 'MID' ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('⚔️'),
      new ButtonBuilder()
        .setCustomId(`build_${campeon}_ADC`)
        .setLabel('ADC')
        .setStyle(rol === 'ADC' ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('🏹'),
      new ButtonBuilder()
        .setCustomId(`build_${campeon}_SUPPORT`)
        .setLabel('SUP')
        .setStyle(rol === 'SUPPORT' ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('💚')
    );

  await interaction.editReply({ embeds: [embed], components: [row] });
}
