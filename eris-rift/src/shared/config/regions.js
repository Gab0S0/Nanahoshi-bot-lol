/**
 * Mapeo de regiones de Riot Games
 * Platform = servidor de juego (para summoner, league, mastery)
 * Regional = cluster regional (para account, match)
 */

export const REGIONS = {
  // Americas
  NA: { platform: 'na1', regional: 'americas', name: 'North America' },
  BR: { platform: 'br1', regional: 'americas', name: 'Brazil' },
  LAN: { platform: 'la1', regional: 'americas', name: 'Latin America North' },
  LAS: { platform: 'la2', regional: 'americas', name: 'Latin America South' },
  OCE: { platform: 'oc1', regional: 'americas', name: 'Oceania' },

  // Europe
  EUW: { platform: 'euw1', regional: 'europe', name: 'Europe West' },
  EUNE: { platform: 'eun1', regional: 'europe', name: 'Europe Nordic & East' },
  TR: { platform: 'tr1', regional: 'europe', name: 'Turkey' },
  RU: { platform: 'ru', regional: 'europe', name: 'Russia' },

  // Asia
  KR: { platform: 'kr', regional: 'asia', name: 'Korea' },
  JP: { platform: 'jp1', regional: 'asia', name: 'Japan' },
};

export const REGION_CHOICES = Object.entries(REGIONS).map(([key, value]) => ({
  name: `${key} - ${value.name}`,
  value: key,
}));

export function getRegion(regionKey) {
  const region = REGIONS[regionKey.toUpperCase()];
  if (!region) {
    throw new Error(`Región no soportada: ${regionKey}`);
  }
  return region;
}

export function getPlatformUrl(regionKey) {
  const region = getRegion(regionKey);
  return `https://${region.platform}.api.riotgames.com`;
}

export function getRegionalUrl(regionKey) {
  const region = getRegion(regionKey);
  return `https://${region.regional}.api.riotgames.com`;
}
