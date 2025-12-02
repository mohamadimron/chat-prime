class SocketHandler {
  constructor(io, logger) {
    this.io = io;
    this.logger = logger;
    this.clients = new Map(); // Store client information
    this.setupSocketEvents();
  }

  setupSocketEvents() {
    this.io.on('connection', (socket) => {
      this.logger.info(`Client connected: ${socket.id}`);
      
      // Store client info
      this.clients.set(socket.id, {
        id: socket.id,
        connectedAt: new Date(),
        lastActivity: new Date()
      });

      // Handle client activity updates
      socket.on('activity', (data) => {
        this.logger.info(`Activity from ${socket.id}:`, data);
        this.updateClientActivity(socket.id);
      });

      // Handle dashboard updates
      socket.on('dashboard_update', (data) => {
        this.logger.info(`Dashboard update from ${socket.id}:`, data);
        // Broadcast to all clients (except sender)
        socket.broadcast.emit('dashboard_update_received', {
          ...data,
          timestamp: new Date().toISOString()
        });
      });

      // Handle settings updates
      socket.on('settings_update', (data) => {
        this.logger.info(`Settings update from ${socket.id}:`, data);
        // Broadcast to all clients (except sender) that settings changed
        socket.broadcast.emit('settings_updated', {
          ...data,
          updatedBy: socket.id,
          timestamp: new Date().toISOString()
        });
      });

      // Handle general messages
      socket.on('message', (data) => {
        this.logger.info(`Message from ${socket.id}:`, data);
        // Echo back to sender with timestamp
        socket.emit('message_echo', {
          ...data,
          echo: true,
          timestamp: new Date().toISOString()
        });
      });

      // Handle disconnection
      socket.on('disconnect', (reason) => {
        this.logger.info(`Client disconnected: ${socket.id}, reason: ${reason}`);
        this.clients.delete(socket.id);
      });

      // Handle errors
      socket.on('error', (error) => {
        this.logger.error(`Socket error for ${socket.id}:`, error);
      });
    });
  }

  updateClientActivity(socketId) {
    const client = this.clients.get(socketId);
    if (client) {
      client.lastActivity = new Date();
    }
  }

  // Broadcast message to all clients
  broadcastToAll(event, data) {
    this.io.emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // Broadcast message to all clients except sender
  broadcastToOthers(socketId, event, data) {
    this.io.to(socketId).emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // Send message to specific client
  sendToClient(socketId, event, data) {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit(event, {
        ...data,
        timestamp: new Date().toISOString()
      });
    }
  }

  // Get connected client count
  getClientCount() {
    return this.io.engine.clientsCount;
  }

  // Get client information
  getClientInfo() {
    return Array.from(this.clients.values());
  }
}

module.exports = SocketHandler;