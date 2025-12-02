const Server = require('./server');

// Create and start the server
const server = new Server();
server.start();

// Export for use in other modules if needed
module.exports = server;