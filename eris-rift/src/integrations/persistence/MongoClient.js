import { MongoClient } from 'mongodb';
import { config } from '../../shared/config/index.js';
import { logger } from '../../shared/logger.js';

/**
 * Cliente MongoDB singleton
 */
class MongoDBClient {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async connect() {
    if (!config.database.mongoUrl) {
      logger.warn('MongoDB URL no configurada');
      return false;
    }

    try {
      this.client = new MongoClient(config.database.mongoUrl);
      await this.client.connect();
      
      this.db = this.client.db(config.database.dbName);
      
      logger.info(`MongoDB conectado: ${config.database.dbName}`);
      return true;
    } catch (error) {
      logger.error('Error conectando a MongoDB:', error.message);
      return false;
    }
  }

  getCollection(name) {
    if (!this.db) {
      throw new Error('MongoDB no conectado');
    }
    return this.db.collection(name);
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      logger.info('MongoDB desconectado');
    }
  }
}

// Singleton
export const mongoClient = new MongoDBClient();
