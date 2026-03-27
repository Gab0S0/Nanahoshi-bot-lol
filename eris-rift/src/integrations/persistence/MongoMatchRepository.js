import { mongoClient } from './MongoClient.js';

/**
 * Repository para partidas en MongoDB
 */
export class MongoMatchRepository {
  constructor() {
    this.collectionName = 'matches';
  }

  get collection() {
    return mongoClient.getCollection(this.collectionName);
  }

  async findByMatchId(matchId) {
    return this.collection.findOne(
      { matchId },
      { projection: { _id: 0 } }
    );
  }

  async findByPuuid(puuid, limit = 20) {
    return this.collection
      .find(
        { 'participants.puuid': puuid },
        { projection: { _id: 0 } }
      )
      .sort({ gameCreation: -1 })
      .limit(limit)
      .toArray();
  }

  async insert(match) {
    // Las partidas son inmutables, solo insertar si no existe
    const existing = await this.findByMatchId(match.matchId);
    if (existing) return false;

    await this.collection.insertOne(match);
    return true;
  }

  async bulkInsert(matches) {
    if (matches.length === 0) return 0;

    const operations = matches.map(match => ({
      updateOne: {
        filter: { matchId: match.matchId },
        update: { $setOnInsert: match },
        upsert: true
      }
    }));

    const result = await this.collection.bulkWrite(operations);
    return result.upsertedCount;
  }
}
