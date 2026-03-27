import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { REGION_CHOICES } from '../../shared/config/regions.js';
import { EMBED_COLORS, TIERS } from '../../shared/config/constants.js';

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
      .addChoices(...REGION_CHOICES.slice(0, 10)) // Discord limit 25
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

  // ═══════════════════════════════════════════════════════════
  // MOCK DATA - Será reemplazado con datos reales de Riot API
  // ═══════════════════════════════════════════════════════════
  const mockData = {
    gameName,
    tagLine,
    region,
    level: 287,
    profileIconId: 5367,
    rank: {
      tier: 'DIAMOND',
      division: 'II',
      lp: 45,
      wins: 156,
      losses: 132
    },
    topChampions: [
      { name: 'Yasuo', level: 7, points: 245678 },
      { name: 'Lee Sin', level: 7, points: 189432 },
      { name: 'Thresh', level: 6, points: 98765 }
    ]
  };

  const tierInfo = TIERS[mockData.rank.tier] || TIERS.IRON;
  const winrate = ((mockData.rank.wins / (mockData.rank.wins + mockData.rank.losses)) * 100).toFixed(1);

  // Construir embed
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${mockData.gameName}#${mockData.tagLine}`,
      iconURL: `https://ddragon.leagueoflegends.com/cdn/14.1.1/img/profileicon/${mockData.profileIconId}.png`
    })
    .setTitle(`${tierInfo.emoji} ${tierInfo.name} ${mockData.rank.division}`)
    .setColor(tierInfo.color)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/14.1.1/img/profileicon/${mockData.profileIconId}.png`)
    .addFields(
      { name: '📊 Nivel', value: `${mockData.level}`, inline: true },
      { name: '🏆 LP', value: `${mockData.rank.lp} LP`, inline: true },
      { name: '📈 Winrate', value: `${winrate}% (${mockData.rank.wins}W ${mockData.rank.losses}L)`, inline: true },
      { 
        name: '⭐ Campeones Favoritos', 
        value: mockData.topChampions.map((c, i) => 
          `${['🥇', '🥈', '🥉'][i]} **${c.name}** - M${c.level} (${(c.points / 1000).toFixed(0)}k)`
        ).join('\n'),
        inline: false 
      }
    )
    .setFooter({ text: `🔧 MOCK DATA | Región: ${mockData.region}` })
    .setTimestamp();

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
}
