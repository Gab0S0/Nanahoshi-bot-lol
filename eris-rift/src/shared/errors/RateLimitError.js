import { ErisError } from './ErisError.js';

export class RateLimitError extends ErisError {
  constructor(retryAfter) {
    super(
      'Estoy procesando muchas solicitudes. Intentá de nuevo en unos segundos.',
      'RATE_LIMIT'
    );
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}
