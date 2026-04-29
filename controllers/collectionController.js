const collectionService = require('../services/collectionService');
const imageService = require('../services/imageService');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');

const collectionController = {
  createCollection: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Create collection request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path,
      contentType: req.headers['content-type']
    });
    
    try {
      const result = collectionService.createCollection(req.body);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection created successfully`, {
          collectionId: result.data.id,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.created(
          result.data,
          '藏品创建成功'
        ));
      } else {
        logger.warn(`[${requestId}] Collection creation failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '创建藏品失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in createCollection`, {
        error: error.message,
        stack: error.stack,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  getAllCollections: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Get collections request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path,
      query: req.query
    });
    
    try {
      const result = collectionService.getCollections(req.query);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collections retrieved successfully`, {
          total: result.data.pagination.total,
          page: result.data.pagination.page,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.paginated(
          result.data.list,
          result.data.pagination,
          '获取藏品列表成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get collections failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取藏品列表失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getAllCollections`, {
        error: error.message,
        stack: error.stack,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  getCollectionById: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Get collection by id request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.getCollectionById(collectionId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection retrieved successfully`, {
          collectionId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取藏品详情成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get collection failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取藏品详情失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getCollectionById`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  updateCollection: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Update collection request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path,
      updateFields: Object.keys(req.body)
    });
    
    try {
      const result = collectionService.updateCollection(collectionId, req.body);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection updated successfully`, {
          collectionId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '藏品更新成功'
        ));
      } else {
        logger.warn(`[${requestId}] Update collection failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '更新藏品失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in updateCollection`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  deleteCollection: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Delete collection request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.deleteCollection(collectionId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection deleted successfully`, {
          collectionId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          null,
          '藏品删除成功'
        ));
      } else {
        logger.warn(`[${requestId}] Delete collection failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '删除藏品失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in deleteCollection`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  archiveCollection: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Archive collection request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.archiveCollection(collectionId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection archived successfully`, {
          collectionId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '藏品归档成功'
        ));
      } else {
        logger.warn(`[${requestId}] Archive collection failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '归档藏品失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in archiveCollection`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  uploadImage: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Upload image request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path,
      file: req.file ? { filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype } : null
    });
    
    try {
      const result = imageService.uploadImage(collectionId, req.file);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Image uploaded successfully`, {
          collectionId,
          imagePath: result.data.imagePath,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '图片上传成功'
        ));
      } else {
        logger.warn(`[${requestId}] Image upload failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '上传图片失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in uploadImage`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  removeImage: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    const imagePath = req.params.imagePath;
    
    logger.info(`[${requestId}] Remove image request received`, {
      ip: req.ip,
      collectionId,
      imagePath,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = imageService.removeImage(collectionId, imagePath);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Image removed successfully`, {
          collectionId,
          imagePath,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '图片删除成功'
        ));
      } else {
        logger.warn(`[${requestId}] Remove image failed`, {
          collectionId,
          imagePath,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '资源不存在',
            { id: collectionId, imagePath }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '删除图片失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in removeImage`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        imagePath,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  getCollectionStats: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Get collection stats request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.getCollectionStats();
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection stats retrieved successfully`, {
          total: result.data.total,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取统计信息成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get collection stats failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取统计信息失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getCollectionStats`, {
        error: error.message,
        stack: error.stack,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  getCollectionByUniqueCode: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const uniqueCode = req.params.uniqueCode;
    
    logger.info(`[${requestId}] Get collection by uniqueCode request received`, {
      ip: req.ip,
      uniqueCode,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.getCollectionByUniqueCode(uniqueCode);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection retrieved by uniqueCode successfully`, {
          uniqueCode,
          collectionId: result.data.id,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取藏品详情成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get collection by uniqueCode failed`, {
          uniqueCode,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { uniqueCode }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取藏品详情失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getCollectionByUniqueCode`, {
        error: error.message,
        stack: error.stack,
        uniqueCode,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  unarchiveCollection: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const collectionId = req.params.id;
    
    logger.info(`[${requestId}] Unarchive collection request received`, {
      ip: req.ip,
      collectionId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.unarchiveCollection(collectionId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Collection unarchived successfully`, {
          collectionId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '藏品取消归档成功'
        ));
      } else {
        logger.warn(`[${requestId}] Unarchive collection failed`, {
          collectionId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '藏品不存在',
            { id: collectionId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '取消归档失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in unarchiveCollection`, {
        error: error.message,
        stack: error.stack,
        collectionId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  checkDuplicates: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Check duplicates request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.checkDuplicates();
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Duplicates checked successfully`, {
          total: result.data.total,
          duplicatePairs: result.data.duplicatePairs,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          result.data.duplicatePairs > 0 
            ? `发现 ${result.data.duplicatePairs} 组重复数据` 
            : '未发现重复数据'
        ));
      } else {
        logger.warn(`[${requestId}] Check duplicates failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '检查重复数据失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in checkDuplicates`, {
        error: error.message,
        stack: error.stack,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  repairData: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Repair data request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = collectionService.repairData();
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Data repair completed`, {
          action: result.data.action,
          message: result.data.message,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          result.data.message || '数据修复完成'
        ));
      } else {
        logger.warn(`[${requestId}] Data repair failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '数据修复失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in repairData`, {
        error: error.message,
        stack: error.stack,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  }
};

module.exports = collectionController;
