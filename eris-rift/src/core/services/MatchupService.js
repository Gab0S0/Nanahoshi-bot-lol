import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Matchup - Analiza enfrentamientos usando Data Dragon
 * 
 * FUENTE DE DATOS: Data Dragon (stats base reales)
 * https://ddragon.leagueoflegends.com/cdn/{version}/data/es_MX/champion/{name}.json
 */
export class MatchupService {
  constructor() {
    this.cache = new CacheManager();
    this.cacheInitialized = false;
    this.version = null;
    this.championsBasic = null; // Lista básica de campeones
  }

  async ensureInitialized() {
    if (!this.cacheInitialized) {
      await this.cache.initialize();
      this.cacheInitialized = true;
    }
    if (!this.version) {
      this.version = await this.getLatestVersion();
    }
    if (!this.championsBasic) {
      this.championsBasic = await this.getChampionsBasic();
    }
  }

  /**
   * Analizar matchup entre dos campeones
   */
  async analyzeMatchup(champion1Name, champion2Name) {
    await this.ensureInitialized();

    logger.info(`[MatchupService] Analizando: ${champion1Name} vs ${champion2Name}`);

    // Normalizar nombres (buscar en la lista de campeones)
    const champ1Key = this.findChampionKey(champion1Name);
    const champ2Key = this.findChampionKey(champion2Name);

    if (!champ1Key) {
      throw new Error(`Campeón no encontrado: ${champion1Name}`);
    }
    if (!champ2Key) {
      throw new Error(`Campeón no encontrado: ${champion2Name}`);
    }

    // Obtener datos detallados de ambos campeones
    const [champ1Data, champ2Data] = await Promise.all([
      this.getChampionDetails(champ1Key),
      this.getChampionDetails(champ2Key)
    ]);

    if (!champ1Data || !champ2Data) {
      throw new Error('No se pudieron obtener los datos de los campeones');
    }

    // Construir análisis
    const analysis = this.buildAnalysis(champ1Data, champ2Data);

    return analysis;
  }

  /**
   * Buscar la key correcta de un campeón
   */
  findChampionKey(searchName) {
    if (!this.championsBasic) return null;

    const normalized = searchName.toLowerCase().replace(/[^a-z]/g, '');

    for (const [key, data] of Object.entries(this.championsBasic)) {
      const keyNorm = key.toLowerCase();
      const nameNorm = data.name.toLowerCase().replace(/[^a-z]/g, '');
      
      if (keyNorm === normalized || nameNorm === normalized) {
        return key;
      }
      // Búsqueda parcial
      if (keyNorm.includes(normalized) || nameNorm.includes(normalized)) {
        return key;
      }
    }

    return null;
  }

  /**
   * Obtener versión de Data Dragon
   */
  async getLatestVersion() {
    const cacheKey = 'ddragon:version';
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      const versions = await response.json();
      const latest = versions[0];
      
      await this.cache.set(cacheKey, latest, 1800);
      logger.info(`[DataDragon] Versión: ${latest}`);
      return latest;
    } catch (error) {
      logger.warn('[DataDragon] Error obteniendo versión');
      return '14.24.1';
    }
  }

  /**
   * Obtener lista básica de campeones
   */
  async getChampionsBasic() {
    const cacheKey = `champions:basic:${this.version}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${this.version}/data/es_MX/champion.json`;
      const response = await fetch(url);
      const data = await response.json();
      
      await this.cache.set(cacheKey, data.data, 86400 * 7);
      logger.info(`[DataDragon] ${Object.keys(data.data).length} campeones cargados`);
      return data.data;
    } catch (error) {
      logger.error('[DataDragon] Error obteniendo campeones:', error);
      return {};
    }
  }

  /**
   * Obtener datos detallados de un campeón
   */
  async getChampionDetails(championKey) {
    const cacheKey = `champion:${championKey}:${this.version}`;
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://ddragon.leagueoflegends.com/cdn/${this.version}/data/es_MX/champion/${championKey}.json`;
      logger.debug(`[DataDragon] GET ${url}`);
      
      const response = await fetch(url);
      if (!response.ok) {
        logger.error(`[DataDragon] Error ${response.status} para ${championKey}`);
        return null;
      }
      
      const data = await response.json();
      const champData = data.data[championKey];
      
      await this.cache.set(cacheKey, champData, 86400 * 7);
      return champData;
    } catch (error) {
      logger.error(`[DataDragon] Error obteniendo ${championKey}:`, error);
      return null;
    }
  }

  /**
   * Construir análisis de matchup
   */
  buildAnalysis(champ1, champ2) {
    const stats1 = champ1.stats;
    const stats2 = champ2.stats;

    // Determinar tipo (melee vs ranged)
    const type1 = stats1.attackrange <= 200 ? 'Melee' : 'Ranged';
    const type2 = stats2.attackrange <= 200 ? 'Melee' : 'Ranged';

    // Determinar tipo de daño principal
    const damageType1 = this.getDamageType(champ1);
    const damageType2 = this.getDamageType(champ2);

    // Calcular ventaja de stats
    const statsComparison = this.compareStats(stats1, stats2);

    // Determinar veredicto
    const verdict = this.calculateVerdict(statsComparison, type1, type2, damageType1, damageType2);

    // Generar tips
    const tips = this.generateTips(champ1, champ2, type1, type2, damageType1, damageType2, statsComparison);

    return {
      champion1: {
        id: champ1.key,
        name: champ1.name,
        title: champ1.title,
        tags: champ1.tags,
        stats: {
          hp: Math.round(stats1.hp),
          ad: Math.round(stats1.attackdamage),
          armor: Math.round(stats1.armor),
          mr: Math.round(stats1.spellblock),
          as: stats1.attackspeed.toFixed(3),
          range: stats1.attackrange,
          ms: stats1.movespeed
        },
        type: type1,
        damageType: damageType1,
        spells: champ1.spells.map(s => ({ id: s.id, name: s.name }))
      },
      champion2: {
        id: champ2.key,
        name: champ2.name,
        title: champ2.title,
        tags: champ2.tags,
        stats: {
          hp: Math.round(stats2.hp),
          ad: Math.round(stats2.attackdamage),
          armor: Math.round(stats2.armor),
          mr: Math.round(stats2.spellblock),
          as: stats2.attackspeed.toFixed(3),
          range: stats2.attackrange,
          ms: stats2.movespeed
        },
        type: type2,
        damageType: damageType2,
        spells: champ2.spells.map(s => ({ id: s.id, name: s.name }))
      },
      statsComparison,
      verdict,
      tips,
      version: this.version
    };
  }

  /**
   * Determinar tipo de daño principal
   */
  getDamageType(champ) {
    const tags = champ.tags || [];
    
    // Mages y algunos assassins son AP
    if (tags.includes('Mage')) return 'AP';
    
    // Marksmen son AD
    if (tags.includes('Marksman')) return 'AD';
    
    // Fighters y Tanks suelen ser AD
    if (tags.includes('Fighter') || tags.includes('Tank')) return 'AD';
    
    // Assassins pueden ser mixtos, pero por defecto AD
    if (tags.includes('Assassin')) {
      // Algunos assassins AP conocidos
      const apAssassins = ['Akali', 'Diana', 'Evelynn', 'Fizz', 'Kassadin', 'Katarina', 'Leblanc', 'Ekko'];
      if (apAssassins.includes(champ.name)) return 'AP';
      return 'AD';
    }
    
    // Supports pueden ser AP o utility
    if (tags.includes('Support')) return 'AP';
    
    return 'Mixed';
  }

  /**
   * Comparar stats base
   */
  compareStats(stats1, stats2) {
    return {
      hp: { value1: stats1.hp, value2: stats2.hp, winner: stats1.hp > stats2.hp ? 1 : (stats1.hp < stats2.hp ? 2 : 0) },
      ad: { value1: stats1.attackdamage, value2: stats2.attackdamage, winner: stats1.attackdamage > stats2.attackdamage ? 1 : (stats1.attackdamage < stats2.attackdamage ? 2 : 0) },
      armor: { value1: stats1.armor, value2: stats2.armor, winner: stats1.armor > stats2.armor ? 1 : (stats1.armor < stats2.armor ? 2 : 0) },
      mr: { value1: stats1.spellblock, value2: stats2.spellblock, winner: stats1.spellblock > stats2.spellblock ? 1 : (stats1.spellblock < stats2.spellblock ? 2 : 0) },
      range: { value1: stats1.attackrange, value2: stats2.attackrange, winner: stats1.attackrange > stats2.attackrange ? 1 : (stats1.attackrange < stats2.attackrange ? 2 : 0) },
      ms: { value1: stats1.movespeed, value2: stats2.movespeed, winner: stats1.movespeed > stats2.movespeed ? 1 : (stats1.movespeed < stats2.movespeed ? 2 : 0) }
    };
  }

  /**
   * Calcular veredicto
   */
  calculateVerdict(comparison, type1, type2, dmgType1, dmgType2) {
    let score = 0;
    
    // Puntos por stats
    for (const stat of Object.values(comparison)) {
      if (stat.winner === 1) score += 1;
      if (stat.winner === 2) score -= 1;
    }

    // Ajustes por tipo
    if (type1 === 'Melee' && type2 === 'Ranged') score -= 1;
    if (type1 === 'Ranged' && type2 === 'Melee') score += 1;

    if (score >= 2) return 'FAVORABLE';
    if (score <= -2) return 'DESFAVORABLE';
    return 'SKILL';
  }

  /**
   * Generar tips contextuales
   */
  generateTips(champ1, champ2, type1, type2, dmgType1, dmgType2, comparison) {
    const tips = [];

    // Tips por tipo melee vs ranged
    if (type1 === 'Melee' && type2 === 'Ranged') {
      tips.push(`${champ2.name} tiene ventaja de rango (${comparison.range.value2}). Buscá trades cortos.`);
      tips.push('Esperá a nivel 2-3 para tradear con ventaja de habilidades.');
    }
    if (type1 === 'Ranged' && type2 === 'Melee') {
      tips.push(`Aprovechá tu rango (${comparison.range.value1}) para pokear constantemente.`);
      tips.push(`Cuidado si ${champ2.name} cierra distancia.`);
    }

    // Tips por tipo de daño
    if (dmgType2 === 'AP' && comparison.mr.winner === 2) {
      tips.push('Considerá MR temprana (Null-Magic Mantle).');
    }
    if (dmgType2 === 'AD' && comparison.armor.winner === 2) {
      tips.push('Considerá armadura temprana (Cloth Armor).');
    }

    // Tips por HP
    if (comparison.hp.winner === 1) {
      tips.push('Tenés más HP base, los trades largos te favorecen.');
    }
    if (comparison.hp.winner === 2) {
      tips.push(`${champ2.name} tiene más HP, evitá trades extendidos.`);
    }

    // Tips por velocidad
    if (comparison.ms.winner === 2) {
      tips.push(`${champ2.name} es más rápido (${comparison.ms.value2}ms). Cuidado con kites.`);
    }

    // Tips genéricos de nivel
    tips.push('Tu pico de poder es nivel 6 con la ulti.');

    return tips.slice(0, 4); // Máximo 4 tips
  }

  /**
   * Obtener URL de imagen del campeón
   */
  getChampionImageUrl(championKey) {
    return `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/champion/${championKey}.png`;
  }
}
