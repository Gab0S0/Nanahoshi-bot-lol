/**
 * Constantes globales del juego
 */

// Tiers de ranked
export const TIERS = {
  IRON: { name: 'Hierro', color: 0x5C5C5C, emoji: '🔩' },
  BRONZE: { name: 'Bronce', color: 0xCD7F32, emoji: '🥉' },
  SILVER: { name: 'Plata', color: 0xC0C0C0, emoji: '🥈' },
  GOLD: { name: 'Oro', color: 0xFFD700, emoji: '🥇' },
  PLATINUM: { name: 'Platino', color: 0x00CED1, emoji: '💎' },
  EMERALD: { name: 'Esmeralda', color: 0x50C878, emoji: '💚' },
  DIAMOND: { name: 'Diamante', color: 0xB9F2FF, emoji: '💠' },
  MASTER: { name: 'Maestro', color: 0x9932CC, emoji: '👑' },
  GRANDMASTER: { name: 'Gran Maestro', color: 0xFF4500, emoji: '🔥' },
  CHALLENGER: { name: 'Aspirante', color: 0x00BFFF, emoji: '⚡' },
};

// Divisiones
export const DIVISIONS = ['I', 'II', 'III', 'IV'];

// Roles
export const ROLES = {
  TOP: { name: 'Top', emoji: '🛡️' },
  JUNGLE: { name: 'Jungla', emoji: '🌲' },
  MID: { name: 'Mid', emoji: '⚔️' },
  ADC: { name: 'ADC', emoji: '🏹' },
  SUPPORT: { name: 'Support', emoji: '💚' },
};

// Tipos de cola
export const QUEUE_TYPES = {
  RANKED_SOLO_5x5: { name: 'Solo/Duo', short: 'SoloQ' },
  RANKED_FLEX_SR: { name: 'Flexible', short: 'Flex' },
  RANKED_TFT: { name: 'TFT', short: 'TFT' },
};

// IDs de colas
export const QUEUE_IDS = {
  420: 'Ranked Solo/Duo',
  440: 'Ranked Flex',
  400: 'Normal Draft',
  430: 'Normal Blind',
  450: 'ARAM',
  900: 'URF',
};

// Data Dragon base URL
export const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';

// Colores para embeds
export const EMBED_COLORS = {
  SUCCESS: 0x4CAF50,
  ERROR: 0xF44336,
  WARNING: 0xFFC107,
  INFO: 0x2196F3,
  NEUTRAL: 0x2F3136,
  ERIS: 0x9B59B6, // Color principal del bot
};
