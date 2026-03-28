/**
 * Builds curadas por campeón - Parche 16.6
 * 
 * Fuente: Meta actual, guías de alto elo, Data Dragon items
 * 
 * Estructura:
 * - core: Items que SIEMPRE se construyen (en orden)
 * - boots: Botas recomendadas
 * - situational: Items según contexto
 * - runes: Keystone y árbol principal
 * - playstyle: Tip corto de cómo jugar
 */

export const CHAMPION_BUILDS = {
  // ═══════════════════════════════════════════════════════════════
  // FIGHTERS / BRUISERS (TOP)
  // ═══════════════════════════════════════════════════════════════
  
  Camille: {
    role: 'TOP',
    damageType: 'AD',
    core: ['Trinity Force', 'Ravenous Hydra', 'Sterak\'s Gage'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Splitpush y picks. Usar E para engages. Q2 es true damage.'
  },

  Mordekaiser: {
    role: 'TOP',
    damageType: 'AP',
    core: ['Riftmaker', 'Rylai\'s Crystal Scepter', 'Zhonya\'s Hourglass'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Spirit Visage',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Banshee\'s Veil'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Ultear al carry enemigo. Peleas extendidas con sustain de pasiva.'
  },

  Darius: {
    role: 'TOP',
    damageType: 'AD',
    core: ['Trinity Force', 'Sterak\'s Gage', 'Dead Man\'s Plate'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Black Cleaver',
      vsBurst: 'Death\'s Dance'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Stackear pasiva, ejecutar con R. Ghost para perseguir.'
  },

  Garen: {
    role: 'TOP',
    damageType: 'AD',
    core: ['Stridebreaker', 'Mortal Reminder', 'Dead Man\'s Plate'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Black Cleaver',
      vsBurst: 'Sterak\'s Gage'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Q silencia, E spinnea, R ejecuta. Simple pero efectivo.'
  },

  Fiora: {
    role: 'TOP',
    damageType: 'AD',
    core: ['Ravenous Hydra', 'Trinity Force', 'Death\'s Dance'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Splitpush, 1v1 insuperable. Procear vitales de R para heal.'
  },

  Jax: {
    role: 'TOP',
    damageType: 'AD',
    core: ['Trinity Force', 'Blade of the Ruined King', 'Sterak\'s Gage'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Wit\'s End',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Death\'s Dance'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'E para bloquear AA, Q para gap close. Late game monster.'
  },

  // ═══════════════════════════════════════════════════════════════
  // MAGES (MID)
  // ═══════════════════════════════════════════════════════════════

  Ahri: {
    role: 'MID',
    damageType: 'AP',
    core: ['Luden\'s Companion', 'Shadowflame', 'Rabadon\'s Deathcap'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Pokear con Q, buscar picks con E charm. R para reposicionar.'
  },

  Syndra: {
    role: 'MID',
    damageType: 'AP',
    core: ['Luden\'s Companion', 'Shadowflame', 'Rabadon\'s Deathcap'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Stackear esferas, R para burst. E para peel y stun.'
  },

  Viktor: {
    role: 'MID',
    damageType: 'AP',
    core: ['Luden\'s Companion', 'Lich Bane', 'Rabadon\'s Deathcap'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Cometa Arcano', tree: 'Brujería' },
    playstyle: 'Farmear para escalar. E poke, W zone control, R en teamfights.'
  },

  Veigar: {
    role: 'MID',
    damageType: 'AP',
    core: ['Luden\'s Companion', 'Rabadon\'s Deathcap', 'Shadowflame'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Banshee\'s Veil'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Stackear AP infinito. E jaula para picks. R ejecuta.'
  },

  // ═══════════════════════════════════════════════════════════════
  // ASSASSINS
  // ═══════════════════════════════════════════════════════════════

  Zed: {
    role: 'MID',
    damageType: 'AD',
    core: ['Youmuu\'s Ghostblade', 'Serylda\'s Grudge', 'Edge of Night'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'W>E>Q poke. R para all-in, volver a sombra para escapar.'
  },

  Talon: {
    role: 'MID',
    damageType: 'AD',
    core: ['Youmuu\'s Ghostblade', 'Serylda\'s Grudge', 'Edge of Night'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Roamear con E por paredes. W>Q>AA para pasiva.'
  },

  Katarina: {
    role: 'MID',
    damageType: 'AP',
    core: ['Hextech Rocketbelt', 'Nashor\'s Tooth', 'Zhonya\'s Hourglass'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Esperar CCs enemigos. E a dagas, R en teamfight para resets.'
  },

  Akali: {
    role: 'MID',
    damageType: 'AP',
    core: ['Hextech Rocketbelt', 'Shadowflame', 'Zhonya\'s Hourglass'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Banshee\'s Veil'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Q poke, W para evadir, E para engage, R para ejecutar.'
  },

  // ═══════════════════════════════════════════════════════════════
  // MARKSMEN (ADC)
  // ═══════════════════════════════════════════════════════════════

  Jinx: {
    role: 'ADC',
    damageType: 'AD',
    core: ['Infinity Edge', 'Phantom Dancer', 'Lord Dominik\'s Regards'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Guardian Angel',
      vsTank: 'Lord Dominik\'s Regards',
      vsBurst: 'Bloodthirster'
    },
    runes: { keystone: 'Cadencia Letal', tree: 'Precisión' },
    playstyle: 'Farmear, escalar. Get Excited! en kills para resets.'
  },

  Caitlyn: {
    role: 'ADC',
    damageType: 'AD',
    core: ['Infinity Edge', 'Rapid Firecannon', 'Lord Dominik\'s Regards'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Guardian Angel',
      vsTank: 'Lord Dominik\'s Regards',
      vsBurst: 'Bloodthirster'
    },
    runes: { keystone: 'Cadencia Letal', tree: 'Precisión' },
    playstyle: 'Abusar rango superior. Trampas para zone control.'
  },

  Kaisa: {
    role: 'ADC',
    damageType: 'AD',
    core: ['Kraken Slayer', 'Nashor\'s Tooth', 'Guinsoo\'s Rageblade'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Wit\'s End',
      vsAD: 'Guardian Angel',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Cadencia Letal', tree: 'Precisión' },
    playstyle: 'Evolucionar Q>E. R para engage seguro en teamfights.'
  },

  Vayne: {
    role: 'ADC',
    damageType: 'AD',
    core: ['Blade of the Ruined King', 'Guinsoo\'s Rageblade', 'Phantom Dancer'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Wit\'s End',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Cadencia Letal', tree: 'Precisión' },
    playstyle: 'Kite, W true damage destroza tanks. R para duelos.'
  },

  Jhin: {
    role: 'ADC',
    damageType: 'AD',
    core: ['Infinity Edge', 'Rapid Firecannon', 'Lord Dominik\'s Regards'],
    boots: 'Boots of Swiftness',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Guardian Angel',
      vsTank: 'Lord Dominik\'s Regards',
      vsBurst: 'Bloodthirster'
    },
    runes: { keystone: 'Flota de Pies', tree: 'Precisión' },
    playstyle: '4th shot crit. W para CC, R para poke/finish.'
  },

  // ═══════════════════════════════════════════════════════════════
  // SUPPORTS
  // ═══════════════════════════════════════════════════════════════

  Thresh: {
    role: 'SUPPORT',
    damageType: 'AD',
    core: ['Locket of the Iron Solari', 'Knight\'s Vow', 'Zeke\'s Convergence'],
    boots: 'Mobility Boots',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Frozen Heart',
      vsTank: 'Staff of Flowing Water',
      vsBurst: 'Knight\'s Vow'
    },
    runes: { keystone: 'Impacto Repentino', tree: 'Dominación' },
    playstyle: 'Q hook para picks. W linterna para salvar aliados.'
  },

  Lux: {
    role: 'SUPPORT',
    damageType: 'AP',
    core: ['Shard of True Ice', 'Redemption', 'Staff of Flowing Water'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Cometa Arcano', tree: 'Brujería' },
    playstyle: 'Q snare + E para poke. W escudo, R para snipes.'
  },

  Nautilus: {
    role: 'SUPPORT',
    damageType: 'AP',
    core: ['Locket of the Iron Solari', 'Zeke\'s Convergence', 'Knight\'s Vow'],
    boots: 'Mobility Boots',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Frozen Heart',
      vsTank: 'Abyssal Mask',
      vsBurst: 'Knight\'s Vow'
    },
    runes: { keystone: 'Impacto Repentino', tree: 'Dominación' },
    playstyle: 'Q hook + R para lockdown. Pasiva root en AA.'
  },

  // ═══════════════════════════════════════════════════════════════
  // JUNGLERS
  // ═══════════════════════════════════════════════════════════════

  LeeSin: {
    role: 'JUNGLE',
    damageType: 'AD',
    core: ['Youmuu\'s Ghostblade', 'Black Cleaver', 'Death\'s Dance'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Early game pressure. Insec con R para picks.'
  },

  Viego: {
    role: 'JUNGLE',
    damageType: 'AD',
    core: ['Blade of the Ruined King', 'Trinity Force', 'Death\'s Dance'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Blade of the Ruined King',
      vsBurst: 'Sterak\'s Gage'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Reset con pasiva tomando cuerpos. R para ejecutar.'
  },

  KhaZix: {
    role: 'JUNGLE',
    damageType: 'AD',
    core: ['Youmuu\'s Ghostblade', 'Edge of Night', 'Serylda\'s Grudge'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Aislar targets para Q bonus. Evolucionar Q>E>R.'
  },

  Evelynn: {
    role: 'JUNGLE',
    damageType: 'AP',
    core: ['Hextech Rocketbelt', 'Shadowflame', 'Rabadon\'s Deathcap'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Banshee\'s Veil'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Pasiva invis post-6. Charm + Q + E + R para oneshot.'
  }
};

/**
 * Builds por arquetipo (fallback si no hay build específica)
 */
export const ARCHETYPE_BUILDS = {
  // Fighters AD
  Fighter_AD: {
    core: ['Trinity Force', 'Sterak\'s Gage', 'Death\'s Dance'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Randuin\'s Omen',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Conquistador', tree: 'Precisión' },
    playstyle: 'Tradeos extendidos, sustain y daño sostenido.'
  },

  // Mages AP
  Mage_AP: {
    core: ['Luden\'s Companion', 'Shadowflame', 'Rabadon\'s Deathcap'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Zhonya\'s Hourglass'
    },
    runes: { keystone: 'Cometa Arcano', tree: 'Brujería' },
    playstyle: 'Poke y burst. Posicionarse atrás en teamfights.'
  },

  // Assassins AD
  Assassin_AD: {
    core: ['Youmuu\'s Ghostblade', 'Edge of Night', 'Serylda\'s Grudge'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Death\'s Dance',
      vsTank: 'Black Cleaver',
      vsBurst: 'Guardian Angel'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Flanquear y eliminar carries. Entrar después del engage.'
  },

  // Assassins AP
  Assassin_AP: {
    core: ['Hextech Rocketbelt', 'Shadowflame', 'Zhonya\'s Hourglass'],
    boots: 'Sorcerer\'s Shoes',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Void Staff',
      vsBurst: 'Banshee\'s Veil'
    },
    runes: { keystone: 'Electrocutar', tree: 'Dominación' },
    playstyle: 'Burst combo. Usar Zhonya después del all-in.'
  },

  // Marksmen
  Marksman_AD: {
    core: ['Infinity Edge', 'Phantom Dancer', 'Lord Dominik\'s Regards'],
    boots: 'Berserker\'s Greaves',
    situational: {
      vsAP: 'Maw of Malmortius',
      vsAD: 'Guardian Angel',
      vsTank: 'Lord Dominik\'s Regards',
      vsBurst: 'Bloodthirster'
    },
    runes: { keystone: 'Cadencia Letal', tree: 'Precisión' },
    playstyle: 'Posición segura, atacar al más cercano. Kite.'
  },

  // Tanks
  Tank: {
    core: ['Heartsteel', 'Sunfire Aegis', 'Thornmail'],
    boots: 'Plated Steelcaps',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Frozen Heart',
      vsTank: 'Sunfire Aegis',
      vsBurst: 'Gargoyle Stoneplate'
    },
    runes: { keystone: 'Garras Inmortales', tree: 'Resolución' },
    playstyle: 'Iniciar y absorber daño. Proteger al carry.'
  },

  // Supports Tank
  Support_Tank: {
    core: ['Locket of the Iron Solari', 'Knight\'s Vow', 'Zeke\'s Convergence'],
    boots: 'Mobility Boots',
    situational: {
      vsAP: 'Force of Nature',
      vsAD: 'Frozen Heart',
      vsTank: 'Abyssal Mask',
      vsBurst: 'Knight\'s Vow'
    },
    runes: { keystone: 'Impacto Repentino', tree: 'Dominación' },
    playstyle: 'Engage y peel. Proteger al ADC.'
  },

  // Supports Enchanter
  Support_Enchanter: {
    core: ['Shard of True Ice', 'Redemption', 'Staff of Flowing Water'],
    boots: 'Ionian Boots of Lucidity',
    situational: {
      vsAP: 'Banshee\'s Veil',
      vsAD: 'Zhonya\'s Hourglass',
      vsTank: 'Staff of Flowing Water',
      vsBurst: 'Mikael\'s Blessing'
    },
    runes: { keystone: 'Guardian', tree: 'Resolución' },
    playstyle: 'Shields y heals. Posición segura, no morir.'
  }
};

/**
 * Mapeo de items a IDs de Data Dragon
 * Usado para obtener iconos
 */
export const ITEM_IDS = {
  // Mythics / Core
  'Trinity Force': '3078',
  'Riftmaker': '4633',
  'Luden\'s Companion': '6655',
  'Hextech Rocketbelt': '3152',
  'Kraken Slayer': '6672',
  'Heartsteel': '6665',
  'Locket of the Iron Solari': '3190',
  'Stridebreaker': '6631',
  'Youmuu\'s Ghostblade': '3142',
  
  // AD Items
  'Ravenous Hydra': '3074',
  'Sterak\'s Gage': '3053',
  'Death\'s Dance': '6333',
  'Black Cleaver': '3071',
  'Blade of the Ruined King': '3153',
  'Guardian Angel': '3026',
  'Maw of Malmortius': '3156',
  'Serylda\'s Grudge': '6694',
  'Edge of Night': '3814',
  'Infinity Edge': '3031',
  'Phantom Dancer': '3046',
  'Lord Dominik\'s Regards': '3036',
  'Rapid Firecannon': '3094',
  'Bloodthirster': '3072',
  'Guinsoo\'s Rageblade': '3124',
  
  // AP Items
  'Shadowflame': '4645',
  'Rabadon\'s Deathcap': '3089',
  'Void Staff': '3135',
  'Zhonya\'s Hourglass': '3157',
  'Banshee\'s Veil': '3102',
  'Nashor\'s Tooth': '3115',
  'Lich Bane': '3100',
  'Rylai\'s Crystal Scepter': '3116',
  'Morellonomicon': '3165',
  
  // Tank Items
  'Dead Man\'s Plate': '3742',
  'Force of Nature': '4401',
  'Randuin\'s Omen': '3143',
  'Thornmail': '3075',
  'Sunfire Aegis': '6662',
  'Frozen Heart': '3110',
  'Spirit Visage': '3065',
  'Gargoyle Stoneplate': '3193',
  'Abyssal Mask': '8020',
  
  // Support Items
  'Knight\'s Vow': '3109',
  'Zeke\'s Convergence': '3050',
  'Redemption': '3107',
  'Staff of Flowing Water': '6616',
  'Shard of True Ice': '3853',
  'Mikael\'s Blessing': '3222',
  'Wit\'s End': '3091',
  
  // Boots
  'Plated Steelcaps': '3047',
  'Mercury\'s Treads': '3111',
  'Sorcerer\'s Shoes': '3020',
  'Berserker\'s Greaves': '3006',
  'Ionian Boots of Lucidity': '3158',
  'Mobility Boots': '3117',
  'Boots of Swiftness': '3009'
};
