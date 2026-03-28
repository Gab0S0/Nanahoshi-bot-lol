import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../shared/config/constants.js';

export const data = new SlashCommandBuilder()
  .setName('build')
  .setDescription('Muestra la build recomendada para un campeón (en mantenimiento)')
  .addStringOption(option =>
    option
      .setName('campeon')
      .setDescription('Nombre del campeón')
      .setRequired(true)
      .setAutocomplete(true)
  );

export async function execute(interaction) {
  const embed = new EmbedBuilder()
    .setTitle('Build en mantenimiento')
    .setDescription('El comando `/build` esta temporalmente deshabilitado mientras mejoramos las recomendaciones.')
    .setColor(EMBED_COLORS.WARNING)
    .setFooter({ text: 'Eris Rift' });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
