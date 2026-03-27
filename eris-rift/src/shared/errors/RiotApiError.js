import { ErisError } from './ErisError.js';

export class RiotApiError extends ErisError {
  constructor(statusCode, endpoint, message) {
    super(message || `Error de Riot API: ${statusCode}`, `RIOT_${statusCode}`);
    this.name = 'RiotApiError';
    this.statusCode = statusCode;
    this.endpoint = endpoint;
  }
}
