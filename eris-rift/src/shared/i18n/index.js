import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Cargar locales
const locales = {
  es: JSON.parse(readFileSync(join(__dirname, 'locales/es.json'), 'utf-8')),
};

let currentLocale = 'es';

/**
 * Obtener texto traducido
 * @param {string} key - Clave en formato "commands.perfil.description"
 * @param {object} params - Parámetros para interpolación
 */
export function t(key, params = {}) {
  const keys = key.split('.');
  let value = locales[currentLocale];
  
  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) {
      return key; // Retornar key si no existe
    }
  }
  
  // Interpolación de parámetros
  if (typeof value === 'string' && Object.keys(params).length > 0) {
    return value.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? `{${key}}`);
  }
  
  return value;
}

export function setLocale(locale) {
  if (locales[locale]) {
    currentLocale = locale;
  }
}

export function getLocale() {
  return currentLocale;
}
