import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';
import { CooldownService } from '../../core/services/CooldownService.js';
import { logger } from '../../shared/logger.js';

const cooldownService = new CooldownService();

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

  try {
    const data = await cooldownService.getChampionCooldowns(campeon);
    const embed = buildCooldownEmbed(data, cdr);
    const row = buildCDRButtons(data.key, cdr);

    await interaction.editReply({ embeds: [embed], components: [row] });

  } catch (error) {
    logger.error('Error en /cooldown:', error);

    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Error')
      .setDescription(error.message || 'No se pudieron obtener los cooldowns.')
      .setColor(EMBED_COLORS.ERROR)
      .addFields({
        name: '💡 Sugerencia',
        value: 'Verificá que el nombre del campeón esté correcto.'
      });

    await interaction.editReply({ embeds: [errorEmbed] });
  }
}

function buildCooldownEmbed(data, cdr) {
  const embed = new EmbedBuilder()
    .setTitle(`⏱️ Cooldowns de ${data.name}`)
    .setDescription(`*${data.title}*\n\nCDR aplicado: **${cdr}%**`)
    .setColor(EMBED_COLORS.INFO)
    .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/${data.version}/img/champion/${data.key}.png`)
    .setTimestamp();

  // Pasiva
  if (data.passive) {
    embed.addFields({
      name: `🔮 Pasiva: ${data.passive.name}`,
      value: data.passive.description || 'Sin descripción',
      inline: false
    });
  }

  // Habilidades Q, W, E, R
  data.spells.forEach(spell => {
    // Calcular cooldowns con CDR
    let cdDisplay = spell.cooldownDisplay;
    if (cdr > 0 && spell.cooldown.length > 0) {
      const reducedCDs = spell.cooldown.map(cd => 
        (cd * (1 - cdr / 100)).toFixed(1)
      );
      // Si todos iguales, mostrar uno
      if (reducedCDs.every(cd => cd === reducedCDs[0])) {
        cdDisplay = `~~${spell.cooldownDisplay}~~ → **${reducedCDs[0]}s**`;
      } else {
        cdDisplay = `~~${spell.cooldownDisplay}~~ → **${reducedCDs.join('/')}s**`;
      }
    } else {
      cdDisplay = `**${spell.cooldownDisplay}**`;
    }

    // Determinar emoji por tecla
    const keyEmoji = { Q: '🔵', W: '🟢', E: '🟡', R: '🔴' };

    embed.addFields({
      name: `${keyEmoji[spell.key]} ${spell.key} - ${spell.name}`,
      value: [
        `⏱️ CD: ${cdDisplay}`,
        `💧 Costo: ${spell.costDisplay}`,
        `📝 ${spell.description.substring(0, 100)}...`
      ].join('\n'),
      inline: true
    });
  });

  embed.setFooter({ text: `Datos de Data Dragon | Parche ${data.version}` });

  return embed;
}

function buildCDRButtons(champKey, currentCDR) {
  const cdrValues = [0, 20, 40, 45];
  
  return new ActionRowBuilder()
    .addComponents(
      ...cdrValues.map(cdr => 
        new ButtonBuilder()
          .setCustomId(`cd_${champKey}_${cdr}`)
          .setLabel(`${cdr}%`)
          .setStyle(currentCDR === cdr ? ButtonStyle.Primary : ButtonStyle.Secondary)
      )
    );
}
