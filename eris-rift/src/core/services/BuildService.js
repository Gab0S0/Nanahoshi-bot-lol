import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { logger } from '../../shared/logger.js';
import { CHAMPION_BUILDS, ARCHETYPE_BUILDS, ITEM_IDS } from '../data/builds.js';

/**
 * Servicio de Builds - Builds curadas + Data Dragon items
 * 
 * FUENTE PRINCIPAL: builds.js (datos curados por campeón/parche)
 * FALLBACK: Arquetipos genéricos si el campeón no tiene build curada
 * RESOLUCIÓN: Cada item se mapea contra Data Dragon para nombre exacto, gold e icono
 */
export class BuildService {
  constructor() {
    this.cache = new CacheManager();
    this.cacheInitialized = false;
    this.version = null;
    this.items = null;
  }

  async ensureInitialized() {
    if (!this.cacheInitialized) {
      await this.cache.initialize();
      this.cacheInitialized = true;
    }
    if (!this.version) {
      this.version = await this.getLatestVersion();
    }
    if (!this.items) {
      this.items = await this.getItems();
    }
  }

  /**
   * Obtener build recomendada para un campeón
   */
  async getBuild(championName, role = null, vsChampion = null) {
    await this.ensureInitialized();

    logger.info(`[BuildService] Build para ${championName}, rol: ${role || 'auto'}, vs: ${vsChampion || 'ninguno'}`);

    const champKey = await this.findChampionKey(championName);
    if (!champKey) {
      throw new Error(`Campeón no encontrado: ${championName}`);
    }

    const champData = await this.getChampionDetails(champKey);
    if (!champData) {
      throw new Error(`No se pudieron obtener datos de ${championName}`);
    }

    // 1. Buscar build curada
    const curatedBuild = this.findCuratedBuild(champData.name, champKey);
    let buildData;
    let source;

    if (curatedBuild) {
      buildData = curatedBuild;
      source = 'curated';
      logger.info(`[BuildService] Build curada para ${champData.name}`);
    } else {
      // 2. Fallback a arquetipo
      const profile = this.analyzeChampionProfile(champData);
      buildData = this.getArchetypeBuild(profile);
      source = 'archetype';
      logger.info(`[BuildService] Build arquetipo para ${champData.name} (${buildData._archetype})`);
    }

    // 3. Resolver items contra Data Dragon
    const resolvedCore = buildData.core.map(name => this.resolveItem(name));
    const resolvedBoots = this.resolveItem(buildData.boots);

    const resolvedSituational = {};
    for (const [key, name] of Object.entries(buildData.situational)) {
      resolvedSituational[key] = this.resolveItem(name);
    }

    const effectiveRole = role || buildData.role || this.analyzeChampionProfile(champData).primaryRole;

    // Gold total = core + boots
    let totalGold = resolvedBoots.gold || 0;
    resolvedCore.forEach(item => { totalGold += item.gold || 0; });

    return {
      champion: {
        name: champData.name,
        title: champData.title,
        key: champKey,
        tags: champData.tags,
        damageType: buildData.damageType || 'AD',
        role: effectiveRole
      },
      core: resolvedCore,
      boots: resolvedBoots,
      situational: resolvedSituational,
      runes: buildData.runes,
      playstyle: buildData.playstyle,
      version: this.version,
      source,
      totalGold,
      vsChampion: vsChampion || null
    };
  }

  /**
   * Buscar build curada por nombre o key del campeón
   */
  findCuratedBuild(champName, champKey) {
    if (CHAMPION_BUILDS[champName]) return CHAMPION_BUILDS[champName];
    if (CHAMPION_BUILDS[champKey]) return CHAMPION_BUILDS[champKey];

    const normalized = champName.replace(/[^a-zA-Z]/g, '').toLowerCase();
    for (const [key, build] of Object.entries(CHAMPION_BUILDS)) {
      const keyNorm = key.replace(/[^a-zA-Z]/g, '').toLowerCase();
      if (keyNorm === normalized) return build;
    }

    return null;
  }

  /**
   * Obtener build de arquetipo según perfil del campeón
   */
  getArchetypeBuild(profile) {
    const { damageType, primaryRole, tags, isTanky } = profile;

    if (primaryRole === 'SUPPORT' && isTanky) {
      return { ...ARCHETYPE_BUILDS.Support_Tank, role: 'SUPPORT', damageType, _archetype: 'Support_Tank' };
    }
    if (primaryRole === 'SUPPORT') {
      return { ...ARCHETYPE_BUILDS.Support_Enchanter, role: 'SUPPORT', damageType, _archetype: 'Support_Enchanter' };
    }
    if (isTanky) {
      return { ...ARCHETYPE_BUILDS.Tank, role: primaryRole, damageType, _archetype: 'Tank' };
    }
    if (tags.includes('Marksman')) {
      return { ...ARCHETYPE_BUILDS.Marksman_AD, role: 'ADC', damageType: 'AD', _archetype: 'Marksman_AD' };
    }
    if (tags.includes('Assassin') && damageType === 'AP') {
      return { ...ARCHETYPE_BUILDS.Assassin_AP, role: primaryRole, damageType, _archetype: 'Assassin_AP' };
    }
    if (tags.includes('Assassin')) {
      return { ...ARCHETYPE_BUILDS.Assassin_AD, role: primaryRole, damageType, _archetype: 'Assassin_AD' };
    }
    if (damageType === 'AP') {
      return { ...ARCHETYPE_BUILDS.Mage_AP, role: primaryRole, damageType, _archetype: 'Mage_AP' };
    }
    return { ...ARCHETYPE_BUILDS.Fighter_AD, role: primaryRole, damageType, _archetype: 'Fighter_AD' };
  }

  /**
   * Resolver un item contra Data Dragon
   * Prioridad: ITEM_IDS → fuzzy match → fallback con warning
   */
  resolveItem(itemName) {
    if (!itemName) return { name: 'N/A', gold: 0, icon: null, found: false };

    // 1. Lookup por ID conocido
    const knownId = ITEM_IDS[itemName];
    if (knownId && this.items && this.items[knownId]) {
      const dd = this.items[knownId];
      return {
        name: dd.name,
        nameEn: itemName,
        id: knownId,
        gold: dd.gold?.total || 0,
        icon: `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/item/${knownId}.png`,
        found: true
      };
    }

    // 2. Fuzzy match contra Data Dragon
    if (this.items) {
      const search = itemName.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const [id, item] of Object.entries(this.items)) {
        const norm = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (norm === search || norm.includes(search)) {
          logger.info(`[BuildService] Fuzzy match: "${itemName}" → ${item.name} (${id})`);
          return {
            name: item.name,
            nameEn: itemName,
            id,
            gold: item.gold?.total || 0,
            icon: `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/item/${id}.png`,
            found: true
          };
        }
      }
    }

    // 3. No encontrado
    logger.warn(`[BuildService] ⚠️ Item NO encontrado en Data Dragon: "${itemName}" (ID conocido: ${knownId || 'ninguno'})`);
    return {
      name: itemName,
      nameEn: itemName,
      id: null,
      gold: 0,
      icon: null,
      found: false
    };
  }

  /**
   * Analizar perfil del campeón desde Data Dragon
   */
  analyzeChampionProfile(champData) {
    const tags = champData.tags || [];

    let damageType = 'AD';
    const apAssassins = ['Akali', 'Diana', 'Evelynn', 'Fizz', 'Kassadin', 'Katarina', 'Leblanc', 'Ekko', 'Elise', 'Nidalee'];

    if (tags.includes('Mage')) damageType = 'AP';
    if (tags.includes('Support') && !tags.includes('Tank')) damageType = 'AP';
    if (apAssassins.includes(champData.name)) damageType = 'AP';

    let primaryRole = 'MID';
    if (tags.includes('Marksman')) primaryRole = 'ADC';
    if (tags.includes('Support')) primaryRole = 'SUPPORT';
    if (tags.includes('Tank') && tags.includes('Fighter')) primaryRole = 'TOP';
    if (tags.includes('Fighter') && !tags.includes('Assassin')) primaryRole = 'TOP';
    if (tags.includes('Assassin') && damageType === 'AD') primaryRole = 'MID';

    const isTanky = tags.includes('Tank') || (champData.stats.armor > 35 && champData.stats.hp > 600);

    return { damageType, primaryRole, isTanky, tags };
  }

  // ═══════════════════════════════════════════════════════════════
  // Métodos auxiliares Data Dragon
  // ═══════════════════════════════════════════════════════════════

  async getLatestVersion() {
    const cacheKey = 'ddragon:version';
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      const versions = await response.json();
      const latest = versions[0];
      await this.cache.set(cacheKey, latest, 1800);
      return latest;
    } catch (error) {
      logger.error('[BuildService] Error obteniendo versión:', error.message);
      return '14.24.1';
    }
  }

  async getItems() {
    const cacheKey = `items:${this.version}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${this.version}/data/es_MX/item.json`;
      const response = await fetch(url);
      const data = await response.json();
      await this.cache.set(cacheKey, data.data, 86400 * 7);
      logger.info(`[BuildService] ${Object.keys(data.data).length} items cargados (v${this.version})`);
      return data.data;
    } catch (error) {
      logger.error('[BuildService] Error cargando items:', error.message);
      return {};
    }
  }

  async findChampionKey(searchName) {
    const championsBasic = await this.getChampionsBasic();
    if (!championsBasic) return null;

    const normalized = searchName.toLowerCase().replace(/[^a-z0-9]/g, '');

    for (const [key, data] of Object.entries(championsBasic)) {
      const keyNorm = key.toLowerCase();
      const nameNorm = data.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (keyNorm === normalized || nameNorm === normalized) return key;
      if (keyNorm.includes(normalized) || nameNorm.includes(normalized)) return key;
    }

    return null;
  }

  async getChampionsBasic() {
    const cacheKey = `champions:basic:${this.version}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${this.version}/data/es_MX/champion.json`;
      const response = await fetch(url);
      const data = await response.json();
      await this.cache.set(cacheKey, data.data, 86400 * 7);
      return data.data;
    } catch (error) {
      logger.error('[BuildService] Error cargando campeones:', error.message);
      return {};
    }
  }

  async getChampionDetails(championKey) {
    const cacheKey = `champion:${championKey}:${this.version}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${this.version}/data/es_MX/champion/${championKey}.json`;
      const response = await fetch(url);
      if (!response.ok) return null;
      const data = await response.json();
      const champData = data.data[championKey];
      await this.cache.set(cacheKey, champData, 86400 * 7);
      return champData;
    } catch (error) {
      logger.error(`[BuildService] Error cargando detalles de ${championKey}:`, error.message);
      return null;
    }
  }
}
