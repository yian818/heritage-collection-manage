const Collection = require('../models/Collection');
const logger = require('../utils/logger');
const security = require('../utils/security');
const { ErrorCode, createError, getHttpStatusCode, isBusinessError, isFileError, isSystemError } = require('../utils/error-codes');

const collectionService = {
  validateYearRange(yearStart, yearEnd) {
    const errors = [];
    
    if (yearStart !== undefined && yearStart !== null && yearStart !== '') {
      const parsed = parseInt(yearStart);
      if (isNaN(parsed) || !Number.isInteger(parsed)) {
        errors.push({ field: 'yearStart', message: '起始年份必须是有效整数', errorCode: ErrorCode.PARAMETER_TYPE });
      } else if (parsed < 1000) {
        errors.push({ field: 'yearStart', message: '起始年份不能小于1000', errorCode: ErrorCode.PARAMETER_RANGE });
      } else if (parsed > new Date().getFullYear()) {
        errors.push({ field: 'yearStart', message: '起始年份不能超过当前年份', errorCode: ErrorCode.PARAMETER_RANGE });
      }
    }
    
    if (yearEnd !== undefined && yearEnd !== null && yearEnd !== '') {
      const parsed = parseInt(yearEnd);
      if (isNaN(parsed) || !Number.isInteger(parsed)) {
        errors.push({ field: 'yearEnd', message: '结束年份必须是有效整数', errorCode: ErrorCode.PARAMETER_TYPE });
      } else if (parsed < 1000) {
        errors.push({ field: 'yearEnd', message: '结束年份不能小于1000', errorCode: ErrorCode.PARAMETER_RANGE });
      } else if (parsed > new Date().getFullYear()) {
        errors.push({ field: 'yearEnd', message: '结束年份不能超过当前年份', errorCode: ErrorCode.PARAMETER_RANGE });
      }
    }
    
    const startNum = parseInt(yearStart);
    const endNum = parseInt(yearEnd);
    if ((yearStart !== undefined && yearStart !== null && yearStart !== '') && 
        (yearEnd !== undefined && yearEnd !== null && yearEnd !== '') &&
        !isNaN(startNum) && !isNaN(endNum) &&
        startNum > endNum) {
      errors.push({ field: 'yearRange', message: '起始年份不能大于结束年份', errorCode: ErrorCode.PARAMETER_RANGE });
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
    if (data.uniqueCode !== undefined) {
      sanitized.uniqueCode = security.sanitizeInput(data.uniqueCode);
    }
    
    return sanitized;
  },

  validateCollectionData(data, isUpdate = false) {
    const errors = [];
    
    if (!isUpdate) {
      if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
        errors.push({ field: 'name', message: '藏品名称是必填项', errorCode: ErrorCode.PARAMETER_MISSING });
      }
      if (!data.material || typeof data.material !== 'string' || data.material.trim() === '') {
        errors.push({ field: 'material', message: '材质是必填项', errorCode: ErrorCode.PARAMETER_MISSING });
      }
    } else {
      if (data.name !== undefined && (typeof data.name !== 'string' || data.name.trim() === '')) {
        errors.push({ field: 'name', message: '藏品名称不能为空', errorCode: ErrorCode.PARAMETER_INVALID });
      }
      if (data.material !== undefined && (typeof data.material !== 'string' || data.material.trim() === '')) {
        errors.push({ field: 'material', message: '材质不能为空', errorCode: ErrorCode.PARAMETER_INVALID });
      }
    }
    
    if (data.collectionYear !== undefined && data.collectionYear !== null) {
      if (isNaN(data.collectionYear) || !Number.isInteger(data.collectionYear)) {
        errors.push({ field: 'collectionYear', message: '收藏年代必须是有效整数', errorCode: ErrorCode.PARAMETER_TYPE });
      } else if (data.collectionYear < 1000) {
        errors.push({ field: 'collectionYear', message: '收藏年代不能小于1000', errorCode: ErrorCode.PARAMETER_RANGE });
      } else if (data.collectionYear > new Date().getFullYear()) {
        errors.push({ field: 'collectionYear', message: '收藏年代不能超过当前年份', errorCode: ErrorCode.PARAMETER_RANGE });
      }
    }
    
    const securityValidation = security.validateInput(data);
    if (!securityValidation.valid) {
      errors.push(...securityValidation.errors.map(e => ({
        ...e,
        errorCode: ErrorCode.PARAMETER_INVALID
      })));
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  },

  wrapError(error) {
    if (error.code && error.message && error.level) {
      return {
        success: false,
        error: error,
        code: getHttpStatusCode(error)
      };
    }
    
    if (error.message && error.message.includes('唯一编号')) {
      return {
        success: false,
        error: createError(ErrorCode.COLLECTION_UNIQUE_CODE_DUPLICATE, error.message),
        code: 400
      };
    }
    
    if (error.message && error.message.includes('重复')) {
      return {
        success: false,
        error: createError(ErrorCode.COLLECTION_DUPLICATE, error.message),
        code: 400
      };
    }
    
    if (error.message && error.message.includes('已归档')) {
      return {
        success: false,
        error: createError(ErrorCode.COLLECTION_ARCHIVED_CANNOT_MODIFY, error.message),
        code: 400
      };
    }
    
    if (error.message && error.message.includes('文件锁')) {
      return {
        success: false,
        error: createError(ErrorCode.FILE_LOCKED, error.message),
        code: 500
      };
    }
    
    if (error.message && error.message.includes('磁盘空间')) {
      return {
        success: false,
        error: createError(ErrorCode.DISK_FULL, error.message),
        code: 507
      };
    }
    
    if (error.message && error.message.includes('权限')) {
      return {
        success: false,
        error: createError(ErrorCode.FILE_PERMISSION_DENIED, error.message),
        code: 500
      };
    }
    
    return {
      success: false,
      error: createError(ErrorCode.INTERNAL_ERROR, error.message),
      code: 500
    };
  },

  createCollection(data) {
    logger.info('Service: Creating collection');
    
    try {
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
      
      const collection = Collection.create(sanitizedData);
      logger.info(`Service: Collection created successfully: ${collection.id}, uniqueCode: ${collection.uniqueCode}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 201
      };
    } catch (error) {
      logger.error(`Service: Error creating collection: ${error.message}`, {
        stack: error.stack,
        data: { name: data.name, material: data.material }
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  getCollections(query) {
    logger.info('Service: Getting collections');
    
    try {
      let { yearStart, yearEnd, material, keyword, page, pageSize, sortBy, sortOrder, archived } = query;
      
      const options = {};
      
      if (yearStart !== undefined && yearStart !== null && yearStart !== '') {
        const parsed = parseInt(yearStart);
        if (!isNaN(parsed)) {
          options.yearStart = parsed;
        }
      }
      
      if (yearEnd !== undefined && yearEnd !== null && yearEnd !== '') {
        const parsed = parseInt(yearEnd);
        if (!isNaN(parsed)) {
          options.yearEnd = parsed;
        }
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
      
      if (material !== undefined && material !== null && material !== '') {
        options.material = security.sanitizeInput(material);
      }
      if (keyword !== undefined && keyword !== null && keyword !== '') {
        options.keyword = security.sanitizeInput(keyword);
      }
      
      if (archived !== undefined && archived !== null && archived !== '') {
        options.archived = archived === 'true' || archived === true;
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
        const allowedSortFields = ['name', 'collectionYear', 'createdAt', 'updatedAt', 'material', 'uniqueCode'];
        if (allowedSortFields.includes(sortBy)) {
          options.sortBy = sortBy;
        }
      }
      
      if (sortOrder !== undefined && sortOrder !== null && sortOrder !== '') {
        if (['asc', 'desc'].includes(sortOrder.toLowerCase())) {
          options.sortOrder = sortOrder.toLowerCase();
        }
      }
      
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
      logger.error(`Service: Error getting collections: ${error.message}`, {
        stack: error.stack
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  getCollectionById(id) {
    logger.info(`Service: Getting collection by id: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.findById(id);
      
      if (!collection) {
        logger.warn(`Service: Collection not found: ${id}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
          code: 404
        };
      }
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collection: ${error.message}`, {
        stack: error.stack,
        id
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  getCollectionByUniqueCode(uniqueCode) {
    logger.info(`Service: Getting collection by uniqueCode: ${uniqueCode}`);
    
    if (!uniqueCode || typeof uniqueCode !== 'string' || uniqueCode.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'uniqueCode', message: '无效的唯一编号', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.findByUniqueCode(uniqueCode);
      
      if (!collection) {
        logger.warn(`Service: Collection not found by uniqueCode: ${uniqueCode}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
          code: 404
        };
      }
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collection by uniqueCode: ${error.message}`, {
        stack: error.stack,
        uniqueCode
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  updateCollection(id, data) {
    logger.info(`Service: Updating collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const existingCollection = Collection.findById(id);
      if (!existingCollection) {
        logger.warn(`Service: Collection not found for update: ${id}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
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
      
      const collection = Collection.update(id, sanitizedData);
      
      if (!collection) {
        return {
          success: false,
          errors: [{ message: '更新藏品失败', errorCode: ErrorCode.INTERNAL_ERROR }],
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
      logger.error(`Service: Error updating collection: ${error.message}`, {
        stack: error.stack,
        id
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  deleteCollection(id) {
    logger.info(`Service: Deleting collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    const collection = Collection.findById(id);
    if (!collection) {
      logger.warn(`Service: Collection not found for deletion: ${id}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
        code: 404
      };
    }
    
    try {
      const deleted = Collection.delete(id);
      
      if (!deleted) {
        return {
          success: false,
          errors: [{ message: '删除藏品失败', errorCode: ErrorCode.INTERNAL_ERROR }],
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
      logger.error(`Service: Error deleting collection: ${error.message}`, {
        stack: error.stack,
        id
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  archiveCollection(id) {
    logger.info(`Service: Archiving collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.archive(id);
      
      if (!collection) {
        logger.warn(`Service: Collection not found for archiving: ${id}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
          code: 404
        };
      }
      
      logger.info(`Service: Collection archived successfully: ${id}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error archiving collection: ${error.message}`, {
        stack: error.stack,
        id
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  unarchiveCollection(id) {
    logger.info(`Service: Unarchiving collection: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const collection = Collection.unarchive(id);
      
      if (!collection) {
        logger.warn(`Service: Collection not found for unarchiving: ${id}`);
        return {
          success: false,
          errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
          code: 404
        };
      }
      
      logger.info(`Service: Collection unarchived successfully: ${id}`);
      
      return {
        success: true,
        data: collection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error unarchiving collection: ${error.message}`, {
        stack: error.stack,
        id
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  getCollectionStats() {
    logger.info('Service: Getting collection statistics');
    
    try {
      const stats = Collection.getStats();
      const storageStats = Collection.getStorageStats();
      
      return {
        success: true,
        data: {
          ...stats,
          storage: storageStats
        },
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting collection stats: ${error.message}`, {
        stack: error.stack
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  checkDuplicates() {
    logger.info('Service: Checking for duplicate collections');
    
    try {
      const result = Collection.getDuplicates();
      
      return {
        success: true,
        data: result,
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error checking duplicates: ${error.message}`, {
        stack: error.stack
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  },

  repairData() {
    logger.info('Service: Repairing data');
    
    try {
      const result = Collection.repairData();
      
      return {
        success: result.success,
        data: result,
        code: result.success ? 200 : 500
      };
    } catch (error) {
      logger.error(`Service: Error repairing data: ${error.message}`, {
        stack: error.stack
      });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message }],
        code: wrapped.code
      };
    }
  }
};

module.exports = collectionService;
