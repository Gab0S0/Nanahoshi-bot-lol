import { logger } from '../../shared/logger.js';

// Lista mock de campeones para autocomplete
const MOCK_CHAMPIONS = [
  'Aatrox', 'Ahri', 'Akali', 'Akshan', 'Alistar', 'Amumu', 'Anivia', 'Annie',
  'Ashe', 'Aurelion Sol', 'Azir', 'Bard', 'Blitzcrank', 'Brand', 'Braum',
  'Caitlyn', 'Camille', 'Cassiopeia', 'Darius', 'Diana', 'Draven', 'Ekko',
  'Elise', 'Evelynn', 'Ezreal', 'Fiora', 'Fizz', 'Galio', 'Gangplank',
  'Garen', 'Gnar', 'Gragas', 'Graves', 'Hecarim', 'Irelia', 'Janna',
  'Jarvan IV', 'Jax', 'Jayce', 'Jhin', 'Jinx', 'Kaisa', 'Karma', 'Karthus',
  'Kassadin', 'Katarina', 'Kayn', 'Kennen', 'Khazix', 'Kindred', 'Kled',
  'Kog Maw', 'LeBlanc', 'Lee Sin', 'Leona', 'Lissandra', 'Lucian', 'Lulu',
  'Lux', 'Malphite', 'Malzahar', 'Maokai', 'Master Yi', 'Miss Fortune',
  'Mordekaiser', 'Morgana', 'Nami', 'Nasus', 'Nautilus', 'Nidalee', 'Nocturne',
  'Orianna', 'Ornn', 'Pantheon', 'Pyke', 'Qiyana', 'Quinn', 'Rakan',
  'Rammus', 'Renekton', 'Rengar', 'Riven', 'Rumble', 'Ryze', 'Samira',
  'Sejuani', 'Senna', 'Seraphine', 'Sett', 'Shaco', 'Shen', 'Sivir',
  'Skarner', 'Sona', 'Soraka', 'Swain', 'Sylas', 'Syndra', 'Tahm Kench',
  'Taliyah', 'Talon', 'Taric', 'Teemo', 'Thresh', 'Tristana', 'Trundle',
  'Tryndamere', 'Twisted Fate', 'Twitch', 'Udyr', 'Urgot', 'Varus', 'Vayne',
  'Veigar', 'Velkoz', 'Vi', 'Viego', 'Viktor', 'Vladimir', 'Warwick',
  'Wukong', 'Xayah', 'Xerath', 'Xin Zhao', 'Yasuo', 'Yone', 'Yorick',
  'Yuumi', 'Zac', 'Zed', 'Ziggs', 'Zilean', 'Zoe', 'Zyra'
];

/**
 * Manejar autocomplete para campeones
 */
export async function handleAutocomplete(client, interaction) {
  const focusedOption = interaction.options.getFocused(true);
  
  logger.debug(`Autocomplete: ${focusedOption.name} = "${focusedOption.value}"`);

  // Autocomplete de campeones
  if (['campeon', 'tu_campeon', 'enemigo', 'vs'].includes(focusedOption.name)) {
    const search = focusedOption.value.toLowerCase();
    
    const filtered = MOCK_CHAMPIONS
      .filter(champ => champ.toLowerCase().includes(search))
      .slice(0, 25) // Discord limit
      .map(champ => ({ name: champ, value: champ }));

    await interaction.respond(filtered);
    return;
  }

  // Default: respuesta vacía
  await interaction.respond([]);
}
