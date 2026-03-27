import Bottleneck from 'bottleneck';
import { config } from '../../shared/config/index.js';
import { logger, logApi } from '../../shared/logger.js';
import { RiotApiError, RateLimitError } from '../../shared/errors/index.js';

/**
 * Cliente HTTP para Riot Games API con rate limiting
 */
export class RiotApiClient {
  constructor() {
    this.apiKey = config.riot.apiKey;
    
    // Rate limiter configurado para Development Key
    // 20 req/sec, 100 req/2min
    this.limiter = new Bottleneck({
      reservoir: 18,
      reservoirRefreshAmount: 18,
      reservoirRefreshInterval: 1000,
      maxConcurrent: 5,
      minTime: 60,
    });

    // Retry configuration
    this.retryConfig = {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 30000,
    };

    logger.info('RiotApiClient inicializado');
  }

  /**
   * Hacer request a Riot API con rate limiting y retries
   */
  async request(url, priority = 5) {
    return this.limiter.schedule({ priority }, async () => {
      return this._executeWithRetry(url);
    });
  }

  async _executeWithRetry(url, attempt = 0) {
    const startTime = Date.now();

    try {
      const response = await fetch(url, {
        headers: {
          'X-Riot-Token': this.apiKey,
          'Accept': 'application/json',
        },
      });

      const duration = Date.now() - startTime;
      logApi(url, response.status, duration);

      // Rate limited
      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get('Retry-After') || '1');
        throw new RateLimitError(retryAfter);
      }

      // Not found
      if (response.status === 404) {
        return null;
      }

      // Client errors (no retry)
      if (response.status >= 400 && response.status < 500) {
        throw new RiotApiError(response.status, url, await response.text());
      }

      // Server errors (retry)
      if (response.status >= 500) {
        throw new RiotApiError(response.status, url, 'Server error');
      }

      return response.json();
    } catch (error) {
      // Retry logic for server errors
      if (this._shouldRetry(error, attempt)) {
        const delay = this._calculateDelay(attempt);
        logger.warn(`Retry ${attempt + 1}/${this.retryConfig.maxRetries} en ${delay}ms`);
        await this._sleep(delay);
        return this._executeWithRetry(url, attempt + 1);
      }

      throw error;
    }
  }

  _shouldRetry(error, attempt) {
    if (attempt >= this.retryConfig.maxRetries) return false;
    if (error instanceof RateLimitError) return false;
    if (error instanceof RiotApiError && error.statusCode < 500) return false;
    return true;
  }

  _calculateDelay(attempt) {
    const delay = this.retryConfig.baseDelay * Math.pow(2, attempt);
    const jitter = Math.random() * 1000;
    return Math.min(delay + jitter, this.retryConfig.maxDelay);
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
