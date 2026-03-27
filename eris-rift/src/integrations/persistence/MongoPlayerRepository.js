import { mongoClient } from './MongoClient.js';

/**
 * Repository para jugadores en MongoDB
 */
export class MongoPlayerRepository {
  constructor() {
    this.collectionName = 'players';
  }

  get collection() {
    return mongoClient.getCollection(this.collectionName);
  }

  async findByPuuid(puuid) {
    return this.collection.findOne(
      { puuid },
      { projection: { _id: 0 } }
    );
  }

  async findByRiotId(gameName, tagLine, region) {
    return this.collection.findOne(
      { 
        'riotId.gameName': { $regex: new RegExp(`^${gameName}$`, 'i') },
        'riotId.tagLine': { $regex: new RegExp(`^${tagLine}$`, 'i') },
        region 
      },
      { projection: { _id: 0 } }
    );
  }

  async upsert(player) {
    const now = new Date();
    
    await this.collection.updateOne(
      { puuid: player.puuid },
      { 
        $set: { ...player, updatedAt: now },
        $setOnInsert: { createdAt: now }
      },
      { upsert: true }
    );
  }

  async updateRanks(puuid, ranks) {
    await this.collection.updateOne(
      { puuid },
      { 
        $set: { 
          lastKnownRanks: ranks,
          updatedAt: new Date()
        }
      }
    );
  }
}
