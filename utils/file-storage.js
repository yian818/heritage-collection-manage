const fs = require('fs');
const path = require('path');
const logger = require('./logger');
const { ErrorCode, createError, isFileError, isSystemError } = require('./error-codes');

const MAX_DATA_SIZE = 50 * 1024 * 1024;
const CACHE_TTL = 5000;
const LOCK_TIMEOUT = 10000;
const LOCK_CHECK_INTERVAL = 100;

class FileStorage {
  constructor(filePath, options = {}) {
    this.filePath = filePath;
    this.cache = null;
    this.cacheTimestamp = 0;
    this.cacheTTL = options.cacheTTL || CACHE_TTL;
    this.maxDataSize = options.maxDataSize || MAX_DATA_SIZE;
    this.lockFilePath = `${filePath}.lock`;
    this.isLocked = false;
    this.lockOwner = null;
    
    this._ensureDirectory();
    this._initBackup();
  }

  _ensureDirectory() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.info(`Created directory: ${dir}`);
      }
    } catch (error) {
      logger.error(`Failed to ensure directory: ${error.message}`, {
        error: error.stack,
        filePath: this.filePath
      });
      throw createError(ErrorCode.FILE_PERMISSION_DENIED, `无法创建目录: ${error.message}`);
    }
  }

  _initBackup() {
    this.backupDir = path.join(path.dirname(this.filePath), '.backup');
    try {
      if (!fs.existsSync(this.backupDir)) {
        fs.mkdirSync(this.backupDir, { recursive: true });
      }
    } catch (error) {
      logger.warn(`Failed to create backup directory: ${error.message}`);
    }
  }

  _createBackup() {
    try {
      if (!fs.existsSync(this.filePath)) return;
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `${path.basename(this.filePath)}.${timestamp}.bak`;
      const backupPath = path.join(this.backupDir, backupFileName);
      
      fs.copyFileSync(this.filePath, backupPath);
      logger.info(`Created backup: ${backupPath}`);
      
      this._cleanupOldBackups();
    } catch (error) {
      logger.warn(`Failed to create backup: ${error.message}`);
    }
  }

  _cleanupOldBackups() {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(f => f.startsWith(path.basename(this.filePath)) && f.endsWith('.bak'))
        .sort()
        .reverse();
      
      const keepCount = 5;
      if (files.length > keepCount) {
        files.slice(keepCount).forEach(file => {
          const filePath = path.join(this.backupDir, file);
          fs.unlinkSync(filePath);
          logger.debug(`Deleted old backup: ${filePath}`);
        });
      }
    } catch (error) {
      logger.warn(`Failed to cleanup old backups: ${error.message}`);
    }
  }

  _isCacheValid() {
    return this.cache !== null && 
           (Date.now() - this.cacheTimestamp) < this.cacheTTL;
  }

  _invalidateCache() {
    this.cache = null;
    this.cacheTimestamp = 0;
    logger.debug(`Cache invalidated for: ${this.filePath}`);
  }

  _updateCache(data) {
    this.cache = data;
    this.cacheTimestamp = Date.now();
    logger.debug(`Cache updated for: ${this.filePath}`);
  }

  async _acquireLock(operationId) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < LOCK_TIMEOUT) {
      try {
        if (!fs.existsSync(this.lockFilePath)) {
          fs.writeFileSync(this.lockFilePath, JSON.stringify({
            owner: operationId,
            timestamp: Date.now(),
            pid: process.pid
          }), { flag: 'wx' });
          
          this.isLocked = true;
          this.lockOwner = operationId;
          logger.debug(`Lock acquired: ${operationId} for ${this.filePath}`);
          return true;
        }
        
        let lockInfo = null;
        try {
          const lockContent = fs.readFileSync(this.lockFilePath, 'utf-8');
          lockInfo = JSON.parse(lockContent);
        } catch (e) {
          fs.unlinkSync(this.lockFilePath);
          continue;
        }
        
        if (lockInfo && Date.now() - lockInfo.timestamp > LOCK_TIMEOUT) {
          logger.warn(`Stale lock detected, removing: ${lockInfo.owner}`);
          fs.unlinkSync(this.lockFilePath);
          continue;
        }
        
        await this._delay(LOCK_CHECK_INTERVAL);
      } catch (error) {
        if (error.code === 'EEXIST') {
          await this._delay(LOCK_CHECK_INTERVAL);
          continue;
        }
        logger.error(`Lock acquisition error: ${error.message}`);
        throw createError(ErrorCode.FILE_LOCKED, `无法获取文件锁: ${error.message}`);
      }
    }
    
    throw createError(ErrorCode.FILE_LOCKED, '获取文件锁超时，请稍后重试');
  }

  _releaseLock(operationId) {
    try {
      if (this.isLocked && this.lockOwner === operationId) {
        if (fs.existsSync(this.lockFilePath)) {
          fs.unlinkSync(this.lockFilePath);
        }
        this.isLocked = false;
        this.lockOwner = null;
        logger.debug(`Lock released: ${operationId} for ${this.filePath}`);
      }
    } catch (error) {
      logger.warn(`Failed to release lock: ${error.message}`);
    }
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  _validateData(data) {
    if (data === undefined || data === null) {
      return { valid: false, error: '数据不能为空' };
    }
    
    try {
      const jsonStr = JSON.stringify(data);
      const size = Buffer.byteLength(jsonStr, 'utf-8');
      
      if (size > this.maxDataSize) {
        return { 
          valid: false, 
          error: `数据大小(${size} bytes)超过限制(${this.maxDataSize} bytes)` 
        };
      }
    } catch (error) {
      return { valid: false, error: `数据序列化失败: ${error.message}` };
    }
    
    return { valid: true };
  }

  _safeReadFileSync() {
    if (!fs.existsSync(this.filePath)) {
      logger.warn(`File not found: ${this.filePath}`);
      return { data: [], isNewFile: true };
    }
    
    try {
      const stats = fs.statSync(this.filePath);
      
      if (stats.size > this.maxDataSize) {
        logger.error(`File too large: ${stats.size} bytes`, { filePath: this.filePath });
        throw createError(ErrorCode.MEMORY_EXCEEDED, `文件过大(${stats.size} bytes)，超过限制`);
      }
      
      if (stats.size === 0) {
        logger.warn(`File is empty: ${this.filePath}`);
        return { data: [], isEmptyFile: true };
      }
      
      const data = fs.readFileSync(this.filePath, 'utf-8');
      
      if (!data || data.trim() === '') {
        logger.warn(`File content is empty: ${this.filePath}`);
        return { data: [], isEmptyFile: true };
      }
      
      try {
        const parsed = JSON.parse(data);
        return { data: parsed, isNewFile: false };
      } catch (jsonError) {
        logger.error(`JSON parse error in file: ${this.filePath}`, {
          error: jsonError.message,
          preview: data.substring(0, 200)
        });
        
        this._createBackup();
        
        throw createError(ErrorCode.FILE_CORRUPTED, `数据文件格式错误: ${jsonError.message}`);
      }
    } catch (error) {
      if (error.code === 'EACCES' || error.code === 'EPERM') {
        logger.error(`Permission denied: ${this.filePath}`);
        throw createError(ErrorCode.FILE_PERMISSION_DENIED, `没有文件访问权限: ${error.message}`);
      }
      
      if (error.code === 'ENOENT') {
        logger.warn(`File not found during read: ${this.filePath}`);
        return { data: [], isNewFile: true };
      }
      
      if (error.code === 'ENOSPC') {
        logger.error(`Disk full: ${this.filePath}`);
        throw createError(ErrorCode.DISK_FULL, '磁盘空间不足');
      }
      
      if (isFileError(error.code) || isSystemError(error.code)) {
        throw error;
      }
      
      logger.error(`Unexpected file read error: ${error.message}`, {
        error: error.stack,
        filePath: this.filePath
      });
      throw createError(ErrorCode.FILE_READ_ERROR, `读取文件失败: ${error.message}`);
    }
  }

  _safeWriteFileSync(data) {
    const validation = this._validateData(data);
    if (!validation.valid) {
      logger.error(`Data validation failed: ${validation.error}`);
      throw createError(ErrorCode.PARAMETER_INVALID, validation.error);
    }
    
    this._ensureDirectory();
    this._createBackup();
    
    const tempFilePath = `${this.filePath}.tmp`;
    
    try {
      const jsonStr = JSON.stringify(data, null, 2);
      fs.writeFileSync(tempFilePath, jsonStr, 'utf-8');
      
      if (fs.existsSync(this.filePath)) {
        fs.unlinkSync(this.filePath);
      }
      
      fs.renameSync(tempFilePath, this.filePath);
      
      logger.info(`Successfully wrote to file: ${this.filePath}`, {
        size: Buffer.byteLength(jsonStr, 'utf-8')
      });
      
      return true;
    } catch (error) {
      if (fs.existsSync(tempFilePath)) {
        try {
          fs.unlinkSync(tempFilePath);
        } catch (cleanupError) {
          logger.warn(`Failed to cleanup temp file: ${cleanupError.message}`);
        }
      }
      
      if (error.code === 'ENOSPC') {
        logger.error(`Disk full during write: ${this.filePath}`);
        throw createError(ErrorCode.DISK_FULL, '磁盘空间不足');
      }
      
      if (error.code === 'EACCES' || error.code === 'EPERM') {
        logger.error(`Permission denied during write: ${this.filePath}`);
        throw createError(ErrorCode.FILE_PERMISSION_DENIED, `没有文件写入权限: ${error.message}`);
      }
      
      logger.error(`Unexpected file write error: ${error.message}`, {
        error: error.stack,
        filePath: this.filePath
      });
      throw createError(ErrorCode.FILE_WRITE_ERROR, `写入文件失败: ${error.message}`);
    }
  }

  read(options = {}) {
    const { useCache = true, forceRefresh = false } = options;
    
    if (useCache && !forceRefresh && this._isCacheValid()) {
      logger.debug(`Returning cached data for: ${this.filePath}`);
      return this.cache;
    }
    
    const result = this._safeReadFileSync();
    const data = result.data;
    
    if (useCache) {
      this._updateCache(data);
    }
    
    return data;
  }

  write(data, options = {}) {
    const { invalidateCache = true, createBackup = true } = options;
    
    if (invalidateCache) {
      this._invalidateCache();
    }
    
    const success = this._safeWriteFileSync(data);
    
    if (invalidateCache && success) {
      this._updateCache(data);
    }
    
    return success;
  }

  async transaction(operation, operationId) {
    const opId = operationId || `op-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`Starting transaction: ${opId}`);
    
    await this._acquireLock(opId);
    
    try {
      const data = this.read({ useCache: false, forceRefresh: true });
      
      const result = await operation(data);
      
      if (result !== undefined) {
        this.write(result, { invalidateCache: true });
      }
      
      this._releaseLock(opId);
      
      logger.info(`Transaction completed: ${opId}`);
      return result;
    } catch (error) {
      this._releaseLock(opId);
      
      logger.error(`Transaction failed: ${opId}`, {
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }

  append(item) {
    const data = this.read();
    data.push(item);
    return this.write(data);
  }

  getStats() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return {
          exists: false,
          size: 0,
          lastModified: null,
          cacheValid: this._isCacheValid()
        };
      }
      
      const stats = fs.statSync(this.filePath);
      
      return {
        exists: true,
        size: stats.size,
        lastModified: stats.mtime.toISOString(),
        created: stats.birthtime.toISOString(),
        cacheValid: this._isCacheValid(),
        cacheAge: this.cache ? Date.now() - this.cacheTimestamp : null
      };
    } catch (error) {
      logger.error(`Failed to get file stats: ${error.message}`);
      return {
        exists: false,
        size: 0,
        lastModified: null,
        error: error.message
      };
    }
  }

  repair() {
    logger.info(`Attempting to repair file: ${this.filePath}`);
    
    try {
      if (!fs.existsSync(this.filePath)) {
        logger.info(`File does not exist, creating empty file`);
        this.write([]);
        return { success: true, action: 'created', message: '创建新的空数据文件' };
      }
      
      try {
        const data = this.read({ useCache: false, forceRefresh: true });
        if (Array.isArray(data)) {
          logger.info(`File is valid, no repair needed`);
          return { success: true, action: 'none', message: '文件格式正确，无需修复' };
        }
      } catch (error) {
        logger.warn(`File is corrupted, attempting recovery: ${error.message}`);
      }
      
      const backupFiles = fs.readdirSync(this.backupDir)
        .filter(f => f.startsWith(path.basename(this.filePath)) && f.endsWith('.bak'))
        .sort()
        .reverse();
      
      for (const backupFile of backupFiles) {
        try {
          const backupPath = path.join(this.backupDir, backupFile);
          const content = fs.readFileSync(backupPath, 'utf-8');
          const data = JSON.parse(content);
          
          if (Array.isArray(data)) {
            fs.copyFileSync(backupPath, this.filePath);
            this._invalidateCache();
            
            logger.info(`Successfully restored from backup: ${backupFile}`);
            return { 
              success: true, 
              action: 'restored', 
              message: `从备份恢复成功: ${backupFile}`,
              backupFile
            };
          }
        } catch (backupError) {
          logger.warn(`Failed to restore from backup ${backupFile}: ${backupError.message}`);
          continue;
        }
      }
      
      logger.warn(`No valid backups found, creating new empty file`);
      this._createBackup();
      this.write([]);
      
      return { 
        success: true, 
        action: 'reset', 
        message: '无法恢复，已重置为空数据文件，原文件已备份' 
      };
      
    } catch (error) {
      logger.error(`Repair failed: ${error.message}`, { stack: error.stack });
      return { 
        success: false, 
        action: 'failed', 
        message: `修复失败: ${error.message}` 
      };
    }
  }
}

module.exports = FileStorage;
