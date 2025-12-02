const winston = require('winston');
const Database = require('./database');

// Custom transport to write logs to SQLite
class SQLiteTransport extends winston.Transport {
  constructor(options) {
    super(options);
    this.db = options.database;
  }

  async log(info, callback) {
    setImmediate(() => {
      this.emit('logged', info);
    });

    // Write log to SQLite database
    if (this.db) {
      try {
        const { level, message, ...meta } = info;
        const metaStr = JSON.stringify(meta);
        
        const sql = 'INSERT INTO logs (level, message, meta) VALUES (?, ?, ?)';
        await this.db.run(sql, [level, message, metaStr]);
      } catch (error) {
        console.error('Error writing log to database:', error);
      }
    }

    callback();
  }
}

class Logger {
  constructor(database) {
    this.db = database;
    
    // Create winston logger with file, console and SQLite transports
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json()
      ),
      defaultMeta: { service: 'dashboard-app' },
      transports: [
        // Console transport
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),
        // File transport - errors
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.splat(),
            winston.format.json()
          )
        }),
        // File transport - combined
        new winston.transports.File({
          filename: 'logs/combined.log',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.splat(),
            winston.format.json()
          )
        }),
        // SQLite transport
        new SQLiteTransport({
          database: this.db,
          level: 'info'
        })
      ]
    });

    // Create logs directory if it doesn't exist
    const fs = require('fs');
    const path = require('path');
    const logsDir = path.join(__dirname, '../logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  // Log info message
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  // Log error message
  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  // Log warning message
  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  // Log debug message
  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  // Log HTTP requests
  http(message, meta = {}) {
    this.logger.http(message, meta);
  }

  // Get logs from database
  async getLogs(limit = 50, offset = 0) {
    try {
      const sql = `SELECT * FROM logs ORDER BY timestamp DESC LIMIT ? OFFSET ?`;
      return await this.db.all(sql, [limit, offset]);
    } catch (error) {
      console.error('Error getting logs from database:', error);
      return [];
    }
  }

  // Get logs by level
  async getLogsWithLevel(level, limit = 50, offset = 0) {
    try {
      const sql = `SELECT * FROM logs WHERE level = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?`;
      return await this.db.all(sql, [level, limit, offset]);
    } catch (error) {
      console.error('Error getting logs from database:', error);
      return [];
    }
  }

  // Clear old logs (older than days specified)
  async clearOldLogs(days = 30) {
    try {
      const dateThreshold = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const sql = `DELETE FROM logs WHERE timestamp < ?`;
      const result = await this.db.run(sql, [dateThreshold.toISOString()]);
      return result;
    } catch (error) {
      console.error('Error clearing old logs:', error);
      return null;
    }
  }
}

module.exports = Logger;