import { CacheManager } from '../../integrations/cache/CacheManager.js';
import { logger } from '../../shared/logger.js';

/**
 * Servicio de Cooldowns - Obtiene datos de habilidades de Data Dragon
 * 
 * FUENTE: Data Dragon champion/{name}.json
 * Campos relevantes de cada spell:
 * - id: "YasuoQ"
 * - name: "Tempestad de Acero"
 * - description: "..."
 * - cooldown: [4, 4, 4, 4, 4] (por nivel de habilidad)
 * - cost: [0, 0, 0, 0, 0] (maná/energía por nivel)
 * - costType: "de Flujo"
 */
export class CooldownService {
  constructor() {
    this.cache = new CacheManager();
    this.cacheInitialized = false;
    this.version = null;
  }

  async ensureInitialized() {
    if (!this.cacheInitialized) {
      await this.cache.initialize();
      this.cacheInitialized = true;
    }
    if (!this.version) {
      this.version = await this.getLatestVersion();
    }
  }

  /**
   * Obtener cooldowns de un campeón
   */
  async getChampionCooldowns(championName) {
    await this.ensureInitialized();

    logger.info(`[CooldownService] Obteniendo cooldowns de ${championName}`);

    // Buscar key correcta del campeón
    const champKey = await this.findChampionKey(championName);
    if (!champKey) {
      throw new Error(`Campeón no encontrado: ${championName}`);
    }

    // Obtener datos detallados
    const champData = await this.getChampionDetails(champKey);
    if (!champData) {
      throw new Error(`No se pudieron obtener datos de ${championName}`);
    }

    // Formatear respuesta
    return {
      name: champData.name,
      title: champData.title,
      key: champKey,
      passive: this.formatPassive(champData.passive),
      spells: this.formatSpells(champData.spells),
      version: this.version
    };
  }

  /**
   * Buscar la key de un campeón
   */
  async findChampionKey(searchName) {
    const championsBasic = await this.getChampionsBasic();
    if (!championsBasic) return null;

    const normalized = searchName.toLowerCase().replace(/[^a-z0-9]/g, '');

    for (const [key, data] of Object.entries(championsBasic)) {
      const keyNorm = key.toLowerCase();
      const nameNorm = data.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      
      if (keyNorm === normalized || nameNorm === normalized) {
        return key;
      }
      if (keyNorm.includes(normalized) || nameNorm.includes(normalized)) {
        return key;
      }
    }

    return null;
  }

  /**
   * Formatear pasiva
   */
  formatPassive(passive) {
    if (!passive) return null;

    return {
      name: passive.name,
      description: this.cleanDescription(passive.description),
      image: `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/passive/${passive.image.full}`
    };
  }

  /**
   * Formatear habilidades
   */
  formatSpells(spells) {
    const keys = ['Q', 'W', 'E', 'R'];
    
    return spells.map((spell, index) => {
      // Cooldowns por nivel de habilidad
      const cooldowns = spell.cooldown || [];
      const costs = spell.cost || [];
      
      // Extraer costo tipo (maná, energía, etc.)
      let costType = spell.costType || '';
      // Limpiar el costType
      costType = costType.replace(/{{ [a-z]+ }}/gi, '').trim();
      if (costType.toLowerCase() === 'mana') costType = 'Maná';
      if (costType.toLowerCase() === 'energy') costType = 'Energía';

      // Determinar si tiene costo
      const hasCost = costs.some(c => c > 0);

      return {
        key: keys[index],
        id: spell.id,
        name: spell.name,
        description: this.cleanDescription(spell.description),
        cooldown: cooldowns,
        cooldownDisplay: this.formatCooldownDisplay(cooldowns),
        cost: costs,
        costDisplay: hasCost ? this.formatCostDisplay(costs, costType) : 'Sin costo',
        costType: costType,
        maxRank: spell.maxrank || 5,
        image: `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/spell/${spell.image.full}`
      };
    });
  }

  /**
   * Formatear display de cooldown
   */
  formatCooldownDisplay(cooldowns) {
    if (!cooldowns || cooldowns.length === 0) return 'N/A';
    
    // Si todos son iguales, mostrar uno solo
    if (cooldowns.every(cd => cd === cooldowns[0])) {
      return `${cooldowns[0]}s`;
    }
    
    return cooldowns.join('/') + 's';
  }

  /**
   * Formatear display de costo
   */
  formatCostDisplay(costs, costType) {
    if (!costs || costs.length === 0) return 'Sin costo';
    
    // Si todos son iguales
    if (costs.every(c => c === costs[0])) {
      return `${costs[0]} ${costType}`;
    }
    
    return costs.join('/') + ` ${costType}`;
  }

  /**
   * Calcular cooldown con CDR
   */
  calculateWithCDR(baseCooldown, cdrPercent) {
    return (baseCooldown * (1 - cdrPercent / 100)).toFixed(1);
  }

  /**
   * Limpiar descripción de HTML y tags
   */
  cleanDescription(description) {
    if (!description) return '';
    
    return description
      // Remover tags HTML
      .replace(/<[^>]+>/g, '')
      // Remover variables de template
      .replace(/\{\{ [^}]+ \}\}/g, '[X]')
      // Remover múltiples espacios
      .replace(/\s+/g, ' ')
      // Limitar longitud
      .substring(0, 200)
      .trim();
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
      return latest;
    } catch (error) {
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
      return data.data;
    } catch (error) {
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

  /**
   * Obtener URL de imagen del campeón
   */
  getChampionImageUrl(championKey) {
    return `https://ddragon.leagueoflegends.com/cdn/${this.version}/img/champion/${championKey}.png`;
  }
}
