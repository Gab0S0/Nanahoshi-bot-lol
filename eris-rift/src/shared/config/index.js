import 'dotenv/config';

export const config = {
  // Discord
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    guildId: process.env.DISCORD_GUILD_ID,
  },

  // Riot Games
  riot: {
    apiKey: process.env.RIOT_API_KEY,
    defaultRegion: process.env.DEFAULT_REGION || 'LAS',
  },

  // Database
  database: {
    mongoUrl: process.env.MONGO_URL,
    dbName: process.env.DB_NAME || 'eris_rift',
  },

  // Cache
  cache: {
    redisUrl: process.env.REDIS_URL,
  },

  // App
  app: {
    language: process.env.DEFAULT_LANGUAGE || 'es',
    logLevel: process.env.LOG_LEVEL || 'info',
    nodeEnv: process.env.NODE_ENV || 'development',
  },

  // Validation
  isValid() {
    const required = ['discord.token', 'discord.clientId'];
    const missing = required.filter(key => {
      const value = key.split('.').reduce((obj, k) => obj?.[k], this);
      return !value;
    });
    return { valid: missing.length === 0, missing };
  }
};
