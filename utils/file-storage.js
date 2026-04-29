const fs = require('fs');
const path = require('path');
const logger = require('./logger');

class FileStorage {
  constructor(filePath) {
    this.filePath = filePath;
    this._ensureDirectory();
  }

  _ensureDirectory() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    }
  }

  read() {
    try {
      if (!fs.existsSync(this.filePath)) {
        logger.warn(`File not found: ${this.filePath}, returning empty array`);
        return [];
      }
      const data = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      logger.error(`Error reading file ${this.filePath}: ${error.message}`);
      return [];
    }
  }

  write(data) {
    try {
      this._ensureDirectory();
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
      logger.info(`Successfully wrote to file: ${this.filePath}`);
      return true;
    } catch (error) {
      logger.error(`Error writing file ${this.filePath}: ${error.message}`);
      return false;
    }
  }

  append(item) {
    const data = this.read();
    data.push(item);
    return this.write(data);
  }
}

module.exports = FileStorage;
