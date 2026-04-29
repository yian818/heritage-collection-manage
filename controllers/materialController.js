const materialService = require('../services/materialService');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');

const materialController = {
  createMaterial: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Create material request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path,
      name: req.body.name
    });
    
    try {
      const result = materialService.createMaterial(req.body);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Material created successfully`, {
          materialId: result.data.id,
          materialName: result.data.name,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.created(
          result.data,
          '材质创建成功'
        ));
      } else {
        logger.warn(`[${requestId}] Material creation failed`, {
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
          result.errors.map(e => e.message).join('; ') || '创建材质失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in createMaterial`, {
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

  getAllMaterials: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Get all materials request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = materialService.getAllMaterials();
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Materials retrieved successfully`, {
          count: result.data.length,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取材质列表成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get materials failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取材质列表失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getAllMaterials`, {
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

  getMaterialById: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const materialId = req.params.id;
    
    logger.info(`[${requestId}] Get material by id request received`, {
      ip: req.ip,
      materialId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = materialService.getMaterialById(materialId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Material retrieved successfully`, {
          materialId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取材质详情成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get material failed`, {
          materialId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '材质不存在',
            { id: materialId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取材质详情失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getMaterialById`, {
        error: error.message,
        stack: error.stack,
        materialId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  updateMaterial: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const materialId = req.params.id;
    
    logger.info(`[${requestId}] Update material request received`, {
      ip: req.ip,
      materialId,
      method: req.method,
      path: req.path,
      updateFields: Object.keys(req.body)
    });
    
    try {
      const result = materialService.updateMaterial(materialId, req.body);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Material updated successfully`, {
          materialId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '材质更新成功'
        ));
      } else {
        logger.warn(`[${requestId}] Update material failed`, {
          materialId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '材质不存在',
            { id: materialId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '更新材质失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in updateMaterial`, {
        error: error.message,
        stack: error.stack,
        materialId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  deleteMaterial: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const materialId = req.params.id;
    
    logger.info(`[${requestId}] Delete material request received`, {
      ip: req.ip,
      materialId,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = materialService.deleteMaterial(materialId);
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Material deleted successfully`, {
          materialId,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          null,
          '材质删除成功'
        ));
      } else {
        logger.warn(`[${requestId}] Delete material failed`, {
          materialId,
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        if (result.code === 404) {
          return res.status(result.code).json(ApiResponse.notFound(
            result.errors.map(e => e.message).join('; ') || '材质不存在',
            { id: materialId }
          ));
        }
        
        if (result.code === 400) {
          return res.status(result.code).json(ApiResponse.validationError(
            result.errors,
            '参数校验失败'
          ));
        }
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '删除材质失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in deleteMaterial`, {
        error: error.message,
        stack: error.stack,
        materialId,
        duration: `${duration}ms`
      });
      
      return res.status(500).json(ApiResponse.error(
        '服务器内部错误，请稍后重试',
        500
      ));
    }
  },

  getMaterialNames: async (req, res) => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    logger.info(`[${requestId}] Get material names request received`, {
      ip: req.ip,
      method: req.method,
      path: req.path
    });
    
    try {
      const result = materialService.getMaterialNames();
      const duration = Date.now() - startTime;
      
      if (result.success) {
        logger.info(`[${requestId}] Material names retrieved successfully`, {
          count: result.data.length,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.success(
          result.data,
          '获取材质名称列表成功'
        ));
      } else {
        logger.warn(`[${requestId}] Get material names failed`, {
          errors: result.errors,
          duration: `${duration}ms`
        });
        
        return res.status(result.code).json(ApiResponse.error(
          result.errors.map(e => e.message).join('; ') || '获取材质名称列表失败',
          result.code
        ));
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`[${requestId}] Unexpected error in getMaterialNames`, {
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

module.exports = materialController;
