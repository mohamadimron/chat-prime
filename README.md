# Dashboard Application

A web dashboard application built with Node.js, SQLite, Socket.IO, and Tabler UI.

## Features

- **Dashboard Interface**: Real-time dashboard with metrics and charts
- **Settings Page**: Comprehensive system configuration
- **Real-time Updates**: Using Socket.IO for live updates
- **SQLite Database**: For storing user data and settings
- **Complete Logging**: With Winston and storage in SQLite
- **Tabler UI**: Modern, responsive UI framework
- **API Endpoints**: RESTful API for data access.

## Project Structure

```
dashboard-app/
├── public/                 # Static files (HTML, CSS, JS)
│   ├── index.html          # Dashboard page
│   ├── settings.html       # Settings page
│   ├── css/               # Custom styles
│   ├── js/                # Client-side JavaScript
│   └── images/            # Image assets
├── src/                   # Server-side source code
│   ├── app.js             # Application entry point
│   ├── server.js          # Main server class
│   ├── database.js        # Database connection and queries
│   ├── logger.js          # Logging system
│   ├── socketHandler.js   # Socket.IO event handling
│   └── settings.js        # Settings management
├── logs/                  # Log files (created automatically)
├── database.db            # SQLite database file (created automatically)
├── package.json           # Project dependencies and scripts
└── README.md             # This file
```

## Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The application will be accessible at `http://localhost:3000`

## Configuration

The application uses environment variables for configuration:
- `PORT`: Port number for the server (default: 3000)

## API Endpoints

- `GET /` - Dashboard page
- `GET /settings` - Settings page
- `GET /health` - Health check
- `GET /api/logs` - Get application logs
- `GET /api/settings` - Get settings
- `POST /api/settings` - Update settings

## Technologies Used

- **Node.js**: JavaScript runtime environment
- **Express**: Web application framework
- **Socket.IO**: Real-time bidirectional event-based communication
- **SQLite3**: Lightweight SQL database
- **Winston**: Logging library
- **Tabler UI**: Dashboard UI framework
- **Nodemon**: Development utility for automatic restarts

## Development

For development, use:
```bash
npm run dev
```

This will start the server with automatic restart on file changes.

## Implementation Details

### Database Integration
- Uses SQLite for persistent storage
- Creates tables for users, settings, and logs automatically
- Provides database class with Promise-based methods

### Real-time Communication
- Socket.IO enables real-time updates across clients
- Broadcasts dashboard and settings updates to all connected clients
- Tracks client connections and activities

### Logging System
- Comprehensive logging using Winston
- Logs to console, files, and SQLite database simultaneously
- Multiple log levels (info, error, warn, debug, http)
- Log rotation and cleanup of old logs

### Settings Management
- Flexible settings system supporting both global and user-specific settings
- API endpoints for getting and updating settings
- Real-time synchronization across clients

### UI Components
- Dashboard page with metrics cards and real-time activity
- Settings page with forms for general, security, and notification settings
- Responsive design using Tabler UI components
- Real-time status indicators

## Architecture Overview

The application follows a modular architecture with clear separation of concerns:

- **Server**: Orchestrates all components and handles HTTP requests
- **Database**: Manages SQLite database connections and queries
- **Logger**: Handles all application logging
- **SocketHandler**: Manages real-time Socket.IO communication
- **SettingsManager**: Handles application settings

This ensures maintainability and scalability of the application.

## Development Notes

- All server-side code is in the `src/` directory
- Client-side assets are in the `public/` directory
- Tabler UI assets are served from node_modules
- Custom CSS is in `public/css/custom.css`
- Log files are created in the `logs/` directory
- The SQLite database file is created as `database.db`

## API Documentation

### Health Check
```
GET /health
```
Returns server status, connected client count, and uptime.

### Get Logs
```
GET /api/logs?limit=50&offset=0
```
Returns application logs with optional pagination.

### Get Settings
```
GET /api/settings?userId=123
```
Returns all settings, with optional user ID for user-specific settings.

### Update Settings
```
POST /api/settings
Content-Type: application/json

{
  "key": "setting_name",
  "value": "setting_value",
  "userId": 123
}
```
Updates a setting and broadcasts to all clients.

## Customization

To customize the application:

1. Modify CSS in `public/css/custom.css`
2. Update dashboard content in `public/index.html`
3. Modify settings forms in `public/settings.html`
4. Add new routes in `src/server.js`
5. Extend database models in `src/database.js`