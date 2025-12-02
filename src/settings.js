const Database = require('./database');

class SettingsManager {
  constructor(db) {
    this.db = db;
  }

  // Get a setting value by key
  async getSetting(key, userId = null) {
    try {
      let sql;
      let params;

      if (userId) {
        // Get user-specific setting
        sql = 'SELECT value FROM settings WHERE key = ? AND user_id = ?';
        params = [key, userId];
      } else {
        // Get global setting (user_id is NULL)
        sql = 'SELECT value FROM settings WHERE key = ? AND user_id IS NULL';
        params = [key];
      }

      const row = await this.db.get(sql, params);
      return row ? row.value : null;
    } catch (error) {
      console.error('Error getting setting:', error);
      return null;
    }
  }

  // Set a setting value
  async setSetting(key, value, userId = null) {
    try {
      // Check if setting already exists
      let existing = await this.getSetting(key, userId);

      let sql;
      let params;

      if (existing !== null) {
        // Update existing setting
        if (userId) {
          sql = 'UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ? AND user_id = ?';
          params = [value, key, userId];
        } else {
          sql = 'UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ? AND user_id IS NULL';
          params = [value, key];
        }
      } else {
        // Insert new setting
        sql = 'INSERT INTO settings (key, value, user_id) VALUES (?, ?, ?)';
        params = [key, value, userId];
      }

      await this.db.run(sql, params);
      return true;
    } catch (error) {
      console.error('Error setting setting:', error);
      return false;
    }
  }

  // Get all settings for a user or all global settings
  async getAllSettings(userId = null) {
    try {
      let sql;
      let params;

      if (userId) {
        sql = 'SELECT key, value FROM settings WHERE user_id = ? OR user_id IS NULL';
        params = [userId];
      } else {
        sql = 'SELECT key, value FROM settings WHERE user_id IS NULL';
        params = [];
      }

      const rows = await this.db.all(sql, params);
      const settings = {};
      
      rows.forEach(row => {
        settings[row.key] = row.value;
      });

      return settings;
    } catch (error) {
      console.error('Error getting all settings:', error);
      return {};
    }
  }

  // Delete a setting
  async deleteSetting(key, userId = null) {
    try {
      let sql;
      let params;

      if (userId) {
        sql = 'DELETE FROM settings WHERE key = ? AND user_id = ?';
        params = [key, userId];
      } else {
        sql = 'DELETE FROM settings WHERE key = ? AND user_id IS NULL';
        params = [key];
      }

      await this.db.run(sql, params);
      return true;
    } catch (error) {
      console.error('Error deleting setting:', error);
      return false;
    }
  }
}

module.exports = SettingsManager;