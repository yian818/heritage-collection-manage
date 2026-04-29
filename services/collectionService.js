const Collection = require('../models/Collection');
const Material = require('../models/Material');
const logger = require('../utils/logger');
const security = require('../utils/security');
const imageUtils = require('../utils/image-utils');

const collectionService = {
  validateYearRange(yearStart, yearEnd) {
    const errors = [];
    
    if (yearStart !== undefined && yearStart !== null) {
      if (isNaN(yearStart) || !Number.isInteger(yearStart)) {
        errors.push({ field: 'yearStart', message: '起始年份必须是有效整数' });
      } else if (yearStart < 1000) {
        errors.push({ field: 'yearStart', message: '起始年份不能小于1000' });
      } else if (yearStart > new Date().getFullYear()) {
        errors.push({ field: 'yearStart', message: '起始年份不能超过当前年份' });
      }
    }
    
    if (yearEnd !== undefined && yearEnd !== null) {
      if (isNaN(yearEnd) || !Number.isInteger(yearEnd)) {
        errors.push({ field: 'yearEnd', message: '结束年份必须是有效整数' });
      } else if (yearEnd < 1000) {
        errors.push({ field: 'yearEnd', message: '结束年份不能小于1000' });
      } else if (yearEnd > new Date().getFullYear()) {
        errors.push({ field: 'yearEnd', message: '结束年份不能超过当前年份' });
      }
    }
    
    if (yearStart !== undefined && yearStart !== null && 
        yearEnd !== undefined && yearEnd !== null &&
        !isNaN(yearStart) && !isNaN(yearEnd) &&
        yearStart > yearEnd) {
      errors.push({ field: 'yearRange', message: '起始年份不能大于结束年份' });
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  },

  sanitizeCollectionData(data) {
    const sanitized = {};
    
    if (data.name !== undefined) {
      sanitized.name = security.sanitizeInput(data.name);
    }
    if (data.description !== undefined) {
      sanitized.description = security.sanitizeInput(data.description);
    }
    if (data.material !== undefined) {
      sanitized.material = security.sanitizeInput(data.material);
    }
    if (data.origin !== undefined) {
      sanitized.origin = security.sanitizeInput(data.origin);
    }
    if (data.artist !== undefined) {
      sanitized.artist = security.sanitizeInput(data.artist);
    }
    if (data.tags !== undefined && Array.isArray(data.tags)) {
      sanitized.tags = security.sanitizeInput(data.tags);
    }
    if (data.collectionYear !== undefined) {
      sanitized.collectionYear = data.collectionYear;
    }
    
    return sanitized;
  },

  validateCollectionData(data, isUpdate = false) {
    const errors = [];
    
    if (!isUpdate) {
      if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
        errors.push({ field: 'name', message: '藏品名称是必填项' });
      }
      if (!data.material || typeof data.material !== 'string' || data.material.trim() === '') {
        errors.push({ field: 'material', message: '材质是必填项' });
      }
    } else {
      if (data.name !== undefined && (typeof data.name !== 'string' || data.name.trim() === '')) {
        errors.push({ field: 'name', message: '藏品名称不能为空' });
      }
      if (data.material !== undefined && (typeof data.material !== 'string' || data.material.trim() === '')) {
        errors.push({ field: 'material', message: '材质不能为空' });
      }
    }
    
    if (data.collectionYear !== undefined) {
      if (isNaN(data.collectionYear) || !Number.isInteger(data.collectionYear)) {
        errors.push({ field: 'collectionYear', message: '收藏年代必须是有效整数' });
      } else if (data.collectionYear < 1000) {
        errors.push({ field: 'collectionYear', message: '收藏年代不能小于1000' });
      } else if (data.collectionYear > new Date().getFullYear()) {
        errors.push({ field: 'collectionYear', message: '收藏年代不能超过当前年份' });
      }
    }
    
    const securityValidation = security.validateInput(data);
    if (!securityValidation.valid) {
      errors.push(...securityValidation.errors);
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  },

  createCollection(data) {
    logger.info('Service: Creating collection');
    
    const sanitizedData = this.sanitizeCollectionData(data);
    
    const validation = this.validateCollectionData(sanitizedData, false);
    if (!validation.valid) {
      logger.warn(`Service: Collection validation failed: ${JSON.stringify(validation.errors)}`);
      return {
        success: false,
        errors: validation.errors,
        code: 400
      };
    }
    
    try {
      const collection = Collection.create(sanitizedData);
      logger.info(`Service: Collection created successfully: ${collection.id}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 201
      };
    } catch (error) {
      logger.error(`Service: Error creating collection: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '创建藏品失败' }],
        code: 500
      };
    }
  },

  getCollections(query) {
    logger.info('Service: Getting collections');
    
    let { yearStart, yearEnd, material, keyword, page, pageSize, sortBy, sortOrder } = query;
    
    const options = {};
    
    if (yearStart !== undefined && yearStart !== null && yearStart !== '') {
      yearStart = parseInt(yearStart);
    } else {
      yearStart = undefined;
    }
    
    if (yearEnd !== undefined && yearEnd !== null && yearEnd !== '') {
      yearEnd = parseInt(yearEnd);
    } else {
      yearEnd = undefined;
    }
    
    const yearValidation = this.validateYearRange(yearStart, yearEnd);
    if (!yearValidation.valid) {
      logger.warn(`Service: Year range validation failed: ${JSON.stringify(yearValidation.errors)}`);
      return {
        success: false,
        errors: yearValidation.errors,
        code: 400
      };
    }
    
    if (yearStart !== undefined) options.yearStart = yearStart;
    if (yearEnd !== undefined) options.yearEnd = yearEnd;
    
    if (material !== undefined && material !== null && material !== '') {
      options.material = security.sanitizeInput(material);
    }
    if (keyword !== undefined && keyword !== null && keyword !== '') {
      options.keyword = security.sanitizeInput(keyword);
    }
    
    if (page !== undefined && page !== null && page !== '') {
      const pageNum = parseInt(page);
      if (!isNaN(pageNum) && pageNum >= 1) {
        options.page = pageNum;
      } else {
        options.page = 1;
      }
    }
    
    if (pageSize !== undefined && pageSize !== null && pageSize !== '') {
      const sizeNum = parseInt(pageSize);
      if (!isNaN(sizeNum) && sizeNum >= 1 && sizeNum <= 100) {
        options.pageSize = sizeNum;
      } else {
        options.pageSize = 10;
      }
    }
    
    if (sortBy !== undefined && sortBy !== null && sortBy !== '') {
      const allowedSortFields = ['name', 'collectionYear', 'createdAt', 'updatedAt', 'material'];
      if (allowedSortFields.includes(sortBy)) {
        options.sortBy = sortBy;
      }
    }
    
    if (sortOrder !== undefined && sortOrder !== null && sortOrder !== '') {
      if (['asc', 'desc'].includes(sortOrder.toLowerCase())) {
        options.sortOrder = sortOrder.toLowerCase();
      }
    }
    
    try {
      const result = Collection.findAll(options);
      logger.info(`Service: Found ${result.pagination.total} collections`);
      
      return {
        success: true,
        data: {
          list: result.list.map(c => c.toJSON()),
          pagination: result.pagination
        },
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collections: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取藏品列表失败' }],
        code: 500
      };
    }
  },

  getCollectionById(id) {
    logger.info(`Service: Getting collection by id: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.findById(id);
      
      if (!collection) {
        logger.warn(`Service: Collection not found: ${id}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在' }],
          code: 404
        };
      }
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collection: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取藏品详情失败' }],
        code: 500
      };
    }
  },

  updateCollection(id, data) {
    logger.info(`Service: Updating collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    const existingCollection = Collection.findById(id);
    if (!existingCollection) {
      logger.warn(`Service: Collection not found for update: ${id}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在' }],
        code: 404
      };
    }
    
    const sanitizedData = this.sanitizeCollectionData(data);
    
    const validation = this.validateCollectionData(sanitizedData, true);
    if (!validation.valid) {
      logger.warn(`Service: Collection update validation failed: ${JSON.stringify(validation.errors)}`);
      return {
        success: false,
        errors: validation.errors,
        code: 400
      };
    }
    
    try {
      const collection = Collection.update(id, sanitizedData);
      
      if (!collection) {
        return {
          success: false,
          errors: [{ message: '更新藏品失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Collection updated successfully: ${id}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error updating collection: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '更新藏品失败' }],
        code: 500
      };
    }
  },

  deleteCollection(id) {
    logger.info(`Service: Deleting collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    const collection = Collection.findById(id);
    if (!collection) {
      logger.warn(`Service: Collection not found for deletion: ${id}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在' }],
        code: 404
      };
    }
    
    if (collection.images && collection.images.length > 0) {
      for (const imagePath of collection.images) {
        const deleted = imageUtils.deleteImageFile(imagePath);
        if (!deleted) {
          logger.warn(`Service: Failed to delete image file: ${imagePath}`);
        }
      }
    }
    
    try {
      const deleted = Collection.delete(id);
      
      if (!deleted) {
        return {
          success: false,
          errors: [{ message: '删除藏品失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Collection deleted successfully: ${id}`);
      
      return {
        success: true,
        data: null,
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error deleting collection: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '删除藏品失败' }],
        code: 500
      };
    }
  },

  archiveCollection(id) {
    logger.info(`Service: Archiving collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    const existingCollection = Collection.findById(id);
    if (!existingCollection) {
      logger.warn(`Service: Collection not found for archiving: ${id}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在' }],
        code: 404
      };
    }
    
    if (existingCollection.archived) {
      return {
        success: false,
        errors: [{ message: '藏品已经归档' }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.archive(id);
      
      if (!collection) {
        return {
          success: false,
          errors: [{ message: '归档藏品失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Collection archived successfully: ${id}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error archiving collection: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '归档藏品失败' }],
        code: 500
      };
    }
  },

  getCollectionStats() {
    logger.info('Service: Getting collection statistics');
    
    try {
      const stats = Collection.getStats();
      
      return {
        success: true,
        data: stats,
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collection stats: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取统计信息失败' }],
        code: 500
      };
    }
  }
};

module.exports = collectionService;
