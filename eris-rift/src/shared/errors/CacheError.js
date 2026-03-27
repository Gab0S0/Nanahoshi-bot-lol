import { ErisError } from './ErisError.js';

export class CacheError extends ErisError {
  constructor(operation, key, originalError) {
    super(`Error de caché en ${operation}: ${key}`, 'CACHE_ERROR');
    this.name = 'CacheError';
    this.operation = operation;
    this.key = key;
    this.originalError = originalError;
  }
}
