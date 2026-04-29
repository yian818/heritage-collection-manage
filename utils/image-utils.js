const path = require('path');
const fs = require('fs');
const config = require('../config');
const logger = require('./logger');

const imageUtils = {
  normalizeImagePath(imagePath) {
    if (!imagePath || typeof imagePath !== 'string') {
      return null;
    }
    
    let normalized = imagePath.trim();
    
    normalized = normalized.replace(/\\/g, '/');
    
    if (normalized.startsWith('./')) {
      normalized = '/' + normalized.slice(2);
    } else if (normalized.startsWith('uploads/')) {
      normalized = '/' + normalized;
    } else if (normalized.startsWith('/uploads/')) {
    } else if (normalized.includes('uploads/')) {
      const idx = normalized.indexOf('uploads/');
      normalized = '/' + normalized.slice(idx);
    }
    
    if (!normalized.startsWith('/uploads/')) {
      if (!normalized.startsWith('/')) {
        normalized = '/uploads/' + normalized;
      }
    }
    
    return normalized;
  },

  getPhysicalPath(imagePath) {
    const normalized = this.normalizeImagePath(imagePath);
    if (!normalized) return null;
    
    const relativePath = normalized.replace(/^\/uploads\//, '');
    return path.join(config.uploads.path, relativePath);
  },

  isImageFileExists(imagePath) {
    const physicalPath = this.getPhysicalPath(imagePath);
    if (!physicalPath) return false;
    
    try {
      return fs.existsSync(physicalPath) && fs.statSync(physicalPath).isFile();
    } catch (err) {
      logger.error(`Error checking image existence: ${err.message}`);
      return false;
    }
  },

  deleteImageFile(imagePath) {
    const physicalPath = this.getPhysicalPath(imagePath);
    if (!physicalPath) {
      logger.warn(`Invalid image path for deletion: ${imagePath}`);
      return false;
    }
    
    try {
      if (fs.existsSync(physicalPath)) {
        fs.unlinkSync(physicalPath);
        logger.info(`Successfully deleted image file: ${physicalPath}`);
        return true;
      }
      logger.warn(`Image file not found for deletion: ${physicalPath}`);
      return false;
    } catch (err) {
      logger.error(`Error deleting image file ${physicalPath}: ${err.message}`);
      return false;
    }
  },

  validateImagePath(imagePath) {
    if (!imagePath || typeof imagePath !== 'string') {
      return { valid: false, reason: '无效的路径格式' };
    }
    
    const normalized = this.normalizeImagePath(imagePath);
    if (!normalized) {
      return { valid: false, reason: '路径标准化失败' };
    }
    
    if (!normalized.startsWith('/uploads/')) {
      return { valid: false, reason: '路径不在允许的上传目录中' };
    }
    
    if (normalized.includes('..')) {
      return { valid: false, reason: '路径包含非法的目录遍历' };
    }
    
    const ext = path.extname(normalized).toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    if (!allowedExts.includes(ext)) {
      return { valid: false, reason: '不支持的图片格式' };
    }
    
    return { valid: true, normalizedPath: normalized };
  },

  generateImageUrl(filename, baseUrl = null) {
    const imagePath = `/uploads/${filename}`;
    if (baseUrl) {
      return `${baseUrl}${imagePath}`;
    }
    return imagePath;
  },

  getImageExtension(filename) {
    return path.extname(filename).toLowerCase().slice(1);
  },

  generateUniqueFilename(originalname) {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 10);
    const ext = path.extname(originalname) || '';
    return `img_${timestamp}_${randomStr}${ext}`;
  }
};

module.exports = imageUtils;
