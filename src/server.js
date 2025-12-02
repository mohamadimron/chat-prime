const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const Database = require('./database');
const Logger = require('./logger');
const SocketHandler = require('./socketHandler');
const SettingsManager = require('./settings');

class Server {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    
    // Initialize database
    this.db = new Database();
    
    // Initialize logger
    this.logger = new Logger(this.db);
    
    // Initialize settings manager
    this.settingsManager = new SettingsManager(this.db);
    
    // Initialize socket handler
    this.socketHandler = new SocketHandler(this.io, this.logger);
    
    this.port = process.env.PORT || 3000;
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupStaticFiles();
  }

  setupMiddleware() {
    // Parse JSON bodies
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    
    // Logging middleware
    this.app.use((req, res, next) => {
      this.logger.http(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
      });
      next();
    });
  }

  setupStaticFiles() {
    // Serve static files from public directory
    this.app.use(express.static(path.join(__dirname, '../public')));
    
    // Serve Tabler CSS and JS from node_modules
    this.app.use('/tabler', express.static(path.join(__dirname, '../node_modules/@tabler/core/dist')));
  }

  setupRoutes() {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        clients: this.socketHandler.getClientCount(),
        uptime: process.uptime()
      });
    });

    // API endpoint to get logs
    this.app.get('/api/logs', async (req, res) => {
      try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const logs = await this.logger.getLogs(limit, offset);
        res.json(logs);
      } catch (error) {
        this.logger.error('Error getting logs', { error: error.message });
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    // API endpoint to get settings
    this.app.get('/api/settings', async (req, res) => {
      try {
        const userId = req.query.userId || null;
        const settings = await this.settingsManager.getAllSettings(userId);
        res.json(settings);
      } catch (error) {
        this.logger.error('Error getting settings', { error: error.message });
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    // API endpoint to update settings
    this.app.post('/api/settings', async (req, res) => {
      try {
        const { key, value, userId } = req.body;
        if (!key) {
          return res.status(400).json({ error: 'Key is required' });
        }
        
        const success = await this.settingsManager.setSetting(key, value, userId);
        if (success) {
          res.json({ success: true });
          // Broadcast settings update to all clients
          this.socketHandler.broadcastToAll('settings_updated', {
            key,
            value,
            userId,
            timestamp: new Date().toISOString()
          });
        } else {
          res.status(500).json({ error: 'Failed to update setting' });
        }
      } catch (error) {
        this.logger.error('Error updating settings', { error: error.message });
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    // Main dashboard route
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });

    // Settings route
    this.app.get('/settings', (req, res) => {
      res.sendFile(path.join(__dirname, '../public/settings.html'));
    });
  }

  start() {
    this.server.listen(this.port, () => {
      this.logger.info(`Server running on port ${this.port}`);
      this.logger.info(`Visit http://localhost:${this.port} to access the dashboard`);
    });

    // Handle server errors
    this.server.on('error', (error) => {
      if (error.syscall !== 'listen') {
        throw error;
      }

      const bind = typeof this.port === 'string'
        ? 'Pipe ' + this.port
        : 'Port ' + this.port;

      switch (error.code) {
        case 'EACCES':
          this.logger.error(bind + ' requires elevated privileges');
          process.exit(1);
          break;
        case 'EADDRINUSE':
          this.logger.error(bind + ' is already in use');
          process.exit(1);
          break;
        default:
          throw error;
      }
    });

    // Graceful shutdown
    process.on('SIGINT', () => {
      this.logger.info('Received SIGINT, shutting down gracefully');
      this.shutdown();
    });

    process.on('SIGTERM', () => {
      this.logger.info('Received SIGTERM, shutting down gracefully');
      this.shutdown();
    });
  }

  shutdown() {
    this.logger.info('Shutting down server...');
    
    // Close socket connections
    this.io.close(() => {
      this.logger.info('Socket.IO server closed');
    });

    // Close database connection
    this.db.close();

    // Close HTTP server
    this.server.close(() => {
      this.logger.info('HTTP server closed');
      process.exit(0);
    });
  }
}

module.exports = Server;