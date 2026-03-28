import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Builds - Recomienda builds basadas en Data Dragon
 * 
 * FUENTE: Data Dragon item.json + lógica de recomendación
 * 
 * LIMITACIONES v1:
 * - No usa datos de winrate real (requeriría scraping de op.gg/u.gg)
 * - Builds basadas en roles y tipo de daño del campeón
 * - Items del parche actual de Data Dragon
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

    // Obtener datos del campeón
    const champKey = await this.findChampionKey(championName);
    if (!champKey) {
      throw new Error(`Campeón no encontrado: ${championName}`);
    }

    const champData = await this.getChampionDetails(champKey);
    if (!champData) {
      throw new Error(`No se pudieron obtener datos de ${championName}`);
    }

    // Determinar perfil del campeón
    const profile = this.analyzeChampionProfile(champData);
    
    // Determinar contexto del matchup si aplica
    let context = 'standard';
    if (vsChampion) {
      const vsKey = await this.findChampionKey(vsChampion);
      if (vsKey) {
        const vsData = await this.getChampionDetails(vsKey);
        if (vsData) {
          context = this.determineContext(champData, vsData);
        }
      }
    }

    // Generar build
    const build = this.generateBuild(profile, context);

    return {
      champion: {
        name: champData.name,
        title: champData.title,
        key: champKey,
        tags: champData.tags,
        damageType: profile.damageType,
        role: role || profile.primaryRole
      },
      context,
      vsChampion: vsChampion || null,
      mythic: build.mythic,
      boots: build.boots,
      core: build.core,
      situational: build.situational,
      runes: build.runes,
      playstyle: build.playstyle,
      totalGold: this.calculateTotalGold(build),
      version: this.version
    };
  }

  /**
   * Analizar perfil del campeón
   */
  analyzeChampionProfile(champData) {
    const tags = champData.tags || [];
    
    // Determinar tipo de daño
    let damageType = 'AD';
    const apChampions = ['Mage'];
    const apAssassins = ['Akali', 'Diana', 'Evelynn', 'Fizz', 'Kassadin', 'Katarina', 'Leblanc', 'Ekko', 'Elise', 'Nidalee'];
    
    if (tags.includes('Mage')) damageType = 'AP';
    if (tags.includes('Support') && !tags.includes('Tank')) damageType = 'AP';
    if (apAssassins.includes(champData.name)) damageType = 'AP';

    // Determinar rol principal
    let primaryRole = 'MID';
    if (tags.includes('Marksman')) primaryRole = 'ADC';
    if (tags.includes('Support')) primaryRole = 'SUPPORT';
    if (tags.includes('Tank') && tags.includes('Fighter')) primaryRole = 'TOP';
    if (tags.includes('Fighter') && !tags.includes('Assassin')) primaryRole = 'TOP';
    if (tags.includes('Assassin') && damageType === 'AD') primaryRole = 'MID';

    // Determinar si es tanky
    const isTanky = tags.includes('Tank') || 
                    (champData.stats.armor > 35 && champData.stats.hp > 600);

    // Determinar si es burst o sustained
    const isBurst = tags.includes('Assassin') || tags.includes('Mage');

    return {
      damageType,
      primaryRole,
      isTanky,
      isBurst,
      tags
    };
  }

  /**
   * Determinar contexto del matchup
   */
  determineContext(champData, vsData) {
    const vsTags = vsData.tags || [];
    const vsStats = vsData.stats;

    // vs Tank
    if (vsTags.includes('Tank') || vsStats.armor > 40) {
      return 'vs_tank';
    }

    // vs Burst (Assassin/Mage)
    if (vsTags.includes('Assassin') || vsTags.includes('Mage')) {
      return 'vs_burst';
    }

    // vs Sustain/Healer
    if (vsData.name === 'Soraka' || vsData.name === 'Yuumi' || 
        vsData.name === 'Aatrox' || vsData.name === 'Vladimir') {
      return 'vs_sustain';
    }

    return 'standard';
  }

  /**
   * Generar build según perfil y contexto
   */
  generateBuild(profile, context) {
    // Builds base por tipo de daño
    if (profile.damageType === 'AP') {
      return this.generateAPBuild(profile, context);
    } else if (profile.tags.includes('Marksman')) {
      return this.generateADCBuild(profile, context);
    } else if (profile.isTanky) {
      return this.generateTankBuild(profile, context);
    } else {
      return this.generateADBuild(profile, context);
    }
  }

  /**
   * Build AP (Mages, AP Assassins)
   */
  generateAPBuild(profile, context) {
    const build = {
      mythic: this.getItem('Stormsurge') || this.getItem('Luden\'s Companion'),
      boots: this.getItem('Sorcerer\'s Shoes') || this.getItem('Botas de Hechicero'),
      core: [
        this.getItem('Shadowflame') || this.getItem('Rabadon\'s Deathcap'),
        this.getItem('Rabadon\'s Deathcap') || this.getItem('Sombrero Mortal de Rabadon'),
        this.getItem('Void Staff') || this.getItem('Bastón del Vacío')
      ],
      situational: {
        vsAP: this.getItem('Banshee\'s Veil') || this.getItem('Velo de la Banshee'),
        vsAD: this.getItem('Zhonya\'s Hourglass') || this.getItem('Reloj de Arena de Zhonya'),
        vsTank: this.getItem('Void Staff') || this.getItem('Bastón del Vacío'),
        vsSustain: this.getItem('Morellonomicon')
      },
      runes: {
        primary: profile.isBurst ? 'Electrocutar' : 'Cometa Arcano',
        tree: 'Dominación/Brujería'
      },
      playstyle: profile.isBurst 
        ? 'Buscar picks y combos rápidos. Entrar cuando haya ventaja numérica.'
        : 'Pokear desde distancia segura. Usar control de masas en teamfights.'
    };

    // Ajustes por contexto
    if (context === 'vs_tank') {
      build.core[2] = this.getItem('Void Staff') || this.getItem('Bastón del Vacío');
      build.playstyle += ' Priorizar penetración mágica vs tanques.';
    }
    if (context === 'vs_burst') {
      build.core.unshift(this.getItem('Zhonya\'s Hourglass') || this.getItem('Reloj de Arena de Zhonya'));
      build.playstyle += ' Guardar Zhonya para el burst enemigo.';
    }

    return build;
  }

  /**
   * Build AD (Fighters, AD Assassins)
   */
  generateADBuild(profile, context) {
    const build = {
      mythic: profile.isBurst 
        ? (this.getItem('Youmuu\'s Ghostblade') || this.getItem('Filo Fantasmal de Youmuu'))
        : (this.getItem('Trinity Force') || this.getItem('Fuerza de la Trinidad')),
      boots: this.getItem('Plated Steelcaps') || this.getItem('Botas Tabi'),
      core: [
        this.getItem('Black Cleaver') || this.getItem('Cuchilla Negra'),
        this.getItem('Death\'s Dance') || this.getItem('Danza de la Muerte'),
        this.getItem('Sterak\'s Gage') || this.getItem('Calibre de Sterak')
      ],
      situational: {
        vsAP: this.getItem('Maw of Malmortius') || this.getItem('Fauces de Malmortius'),
        vsAD: this.getItem('Guardian Angel') || this.getItem('Ángel Guardián'),
        vsTank: this.getItem('Lord Dominik\'s Regards') || this.getItem('Saludos de Lord Dominik'),
        vsSustain: this.getItem('Executioner\'s Calling') || this.getItem('Llamado del Verdugo')
      },
      runes: {
        primary: profile.isBurst ? 'Electrocutar' : 'Conquistador',
        tree: profile.isBurst ? 'Dominación' : 'Precisión'
      },
      playstyle: profile.isBurst
        ? 'Flanquear y eliminar carries. Entrar después del engage inicial.'
        : 'Tradeos extendidos. Usar sustain para ganar peleas largas.'
    };

    if (context === 'vs_tank') {
      build.core[0] = this.getItem('Black Cleaver') || this.getItem('Cuchilla Negra');
    }

    return build;
  }

  /**
   * Build ADC (Marksmen)
   */
  generateADCBuild(profile, context) {
    const build = {
      mythic: this.getItem('Kraken Slayer') || this.getItem('Matakrakens'),
      boots: this.getItem('Berserker\'s Greaves') || this.getItem('Grebas del Berserker'),
      core: [
        this.getItem('Infinity Edge') || this.getItem('Filo Infinito'),
        this.getItem('Phantom Dancer') || this.getItem('Bailarín Fantasma'),
        this.getItem('Lord Dominik\'s Regards') || this.getItem('Saludos de Lord Dominik')
      ],
      situational: {
        vsAP: this.getItem('Wit\'s End') || this.getItem('Ingenio'),
        vsAD: this.getItem('Guardian Angel') || this.getItem('Ángel Guardián'),
        vsTank: this.getItem('Lord Dominik\'s Regards'),
        vsSustain: this.getItem('Mortal Reminder') || this.getItem('Recordatorio Mortal')
      },
      runes: {
        primary: 'Cadencia Letal',
        tree: 'Precisión'
      },
      playstyle: 'Posicionarse atrás del equipo. Atacar al objetivo más cercano seguro. Priorizar supervivencia.'
    };

    if (context === 'vs_burst') {
      build.situational.rush = this.getItem('Shieldbow') || this.getItem('Guardian Angel');
      build.playstyle += ' Considerar Shieldbow si hay mucho burst enemigo.';
    }

    return build;
  }

  /**
   * Build Tank
   */
  generateTankBuild(profile, context) {
    const build = {
      mythic: this.getItem('Heartsteel') || this.getItem('Corazón de Acero'),
      boots: this.getItem('Plated Steelcaps') || this.getItem('Botas de Acero'),
      core: [
        this.getItem('Sunfire Aegis') || this.getItem('Égida de Fuego Solar'),
        this.getItem('Thornmail') || this.getItem('Malla de Espinas'),
        this.getItem('Force of Nature') || this.getItem('Fuerza de la Naturaleza')
      ],
      situational: {
        vsAP: this.getItem('Force of Nature') || this.getItem('Fuerza de la Naturaleza'),
        vsAD: this.getItem('Frozen Heart') || this.getItem('Corazón Helado'),
        vsTank: this.getItem('Sunfire Aegis'),
        vsSustain: this.getItem('Thornmail')
      },
      runes: {
        primary: 'Garras Inmortales',
        tree: 'Resolución'
      },
      playstyle: 'Iniciar peleas y absorber daño. Proteger a los carries. Usar CC en objetivos prioritarios.'
    };

    return build;
  }

  /**
   * Obtener item por nombre
   */
  getItem(itemName) {
    if (!this.items) return { name: itemName, gold: 0 };

    // Buscar item por nombre
    for (const [id, item] of Object.entries(this.items)) {
      if (item.name.toLowerCase().includes(itemName.toLowerCase())) {
        return {
          id,
          name: item.name,
          gold: item.gold?.total || 0,
          image: `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/item/${id}.png`
        };
      }
    }

    return { name: itemName, gold: 0 };
  }

  /**
   * Calcular gold total
   */
  calculateTotalGold(build) {
    let total = 0;
    if (build.mythic?.gold) total += build.mythic.gold;
    if (build.boots?.gold) total += build.boots.gold;
    build.core.forEach(item => {
      if (item?.gold) total += item.gold;
    });
    return total;
  }

  // === Métodos auxiliares ===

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
      logger.info(`[BuildService] ${Object.keys(data.data).length} items cargados`);
      return data.data;
    } catch (error) {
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
      return null;
    }
  }
}
