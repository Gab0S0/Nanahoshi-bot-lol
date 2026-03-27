import winston from 'winston';
import { config } from './config/index.js';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Formato personalizado para logs
const logFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  let log = `${timestamp} [${level}]: ${message}`;
  
  // Agregar metadata si existe
  if (Object.keys(meta).length > 0) {
    log += ` ${JSON.stringify(meta)}`;
  }
  
  // Agregar stack trace si es error
  if (stack) {
    log += `\n${stack}`;
  }
  
  return log;
});

// Crear logger
export const logger = winston.createLogger({
  level: config.app.logLevel,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  transports: [
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'HH:mm:ss' }),
        logFormat
      ),
    }),
  ],
});

// Helpers para logging estructurado
export const logCommand = (commandName, userId, guildId) => {
  logger.info(`Comando ejecutado: /${commandName}`, { userId, guildId });
};

export const logError = (error, context = {}) => {
  logger.error(error.message, { 
    ...context, 
    errorCode: error.code,
    stack: error.stack 
  });
};

export const logApi = (endpoint, status, duration) => {
  logger.debug(`API Request: ${endpoint}`, { status, duration: `${duration}ms` });
};
