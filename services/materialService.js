const Material = require('../models/Material');
const Collection = require('../models/Collection');
const logger = require('../utils/logger');
const security = require('../utils/security');

const materialService = {
  validateMaterialData(data, isUpdate = false) {
    const errors = [];
    
    if (!isUpdate) {
      if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
        errors.push({ field: 'name', message: '材质名称是必填项' });
      } else if (data.name.length > 100) {
        errors.push({ field: 'name', message: '材质名称不能超过100个字符' });
      }
    } else {
      if (data.name !== undefined) {
        if (typeof data.name !== 'string' || data.name.trim() === '') {
          errors.push({ field: 'name', message: '材质名称不能为空' });
        } else if (data.name.length > 100) {
          errors.push({ field: 'name', message: '材质名称不能超过100个字符' });
        }
      }
    }
    
    if (data.description !== undefined && data.description !== null) {
      if (typeof data.description !== 'string') {
        errors.push({ field: 'description', message: '描述必须是字符串' });
      } else if (data.description.length > 500) {
        errors.push({ field: 'description', message: '描述不能超过500个字符' });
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

  sanitizeMaterialData(data) {
    const sanitized = {};
    
    if (data.name !== undefined) {
      sanitized.name = security.sanitizeInput(data.name);
    }
    if (data.description !== undefined) {
      sanitized.description = security.sanitizeInput(data.description);
    }
    
    return sanitized;
  },

  createMaterial(data) {
    logger.info('Service: Creating material');
    
    const sanitizedData = this.sanitizeMaterialData(data);
    
    const validation = this.validateMaterialData(sanitizedData, false);
    if (!validation.valid) {
      logger.warn(`Service: Material validation failed: ${JSON.stringify(validation.errors)}`);
      return {
        success: false,
        errors: validation.errors,
        code: 400
      };
    }
    
    const existingMaterial = Material.findByName(sanitizedData.name);
    if (existingMaterial) {
      logger.warn(`Service: Material already exists: ${sanitizedData.name}`);
      return {
        success: false,
        errors: [{ field: 'name', message: '材质名称已存在' }],
        code: 400
      };
    }
    
    try {
      const material = Material.create(sanitizedData);
      logger.info(`Service: Material created successfully: ${material.id}`);
      
      return {
        success: true,
        data: material.toJSON(),
        code: 201
      };
    } catch (error) {
      logger.error(`Service: Error creating material: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '创建材质失败' }],
        code: 500
      };
    }
  },

  getAllMaterials() {
    logger.info('Service: Getting all materials');
    
    try {
      const materials = Material.findAll();
      
      return {
        success: true,
        data: materials.map(m => m.toJSON()),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting materials: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取材质列表失败' }],
        code: 500
      };
    }
  },

  getMaterialById(id) {
    logger.info(`Service: Getting material by id: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的材质ID' }],
        code: 400
      };
    }
    
    try {
      const material = Material.findById(id);
      
      if (!material) {
        logger.warn(`Service: Material not found: ${id}`);
        return {
          success: false,
          errors: [{ message: '材质不存在' }],
          code: 404
        };
      }
      
      return {
        success: true,
        data: material.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting material: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取材质详情失败' }],
        code: 500
      };
    }
  },

  updateMaterial(id, data) {
    logger.info(`Service: Updating material: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的材质ID' }],
        code: 400
      };
    }
    
    const existingMaterial = Material.findById(id);
    if (!existingMaterial) {
      logger.warn(`Service: Material not found for update: ${id}`);
      return {
        success: false,
        errors: [{ message: '材质不存在' }],
        code: 404
      };
    }
    
    const sanitizedData = this.sanitizeMaterialData(data);
    
    const validation = this.validateMaterialData(sanitizedData, true);
    if (!validation.valid) {
      logger.warn(`Service: Material update validation failed: ${JSON.stringify(validation.errors)}`);
      return {
        success: false,
        errors: validation.errors,
        code: 400
      };
    }
    
    if (sanitizedData.name && sanitizedData.name !== existingMaterial.name) {
      const duplicateMaterial = Material.findByName(sanitizedData.name);
      if (duplicateMaterial) {
        logger.warn(`Service: Material name already exists: ${sanitizedData.name}`);
        return {
          success: false,
          errors: [{ field: 'name', message: '材质名称已存在' }],
          code: 400
        };
      }
    }
    
    try {
      const material = Material.update(id, sanitizedData);
      
      if (!material) {
        return {
          success: false,
          errors: [{ message: '更新材质失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Material updated successfully: ${id}`);
      
      return {
        success: true,
        data: material.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error updating material: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '更新材质失败' }],
        code: 500
      };
    }
  },

  deleteMaterial(id) {
    logger.info(`Service: Deleting material: ${id}`);
    
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的材质ID' }],
        code: 400
      };
    }
    
    const material = Material.findById(id);
    if (!material) {
      logger.warn(`Service: Material not found for deletion: ${id}`);
      return {
        success: false,
        errors: [{ message: '材质不存在' }],
        code: 404
      };
    }
    
    const collectionsResult = Collection.findAll({ material: material.name });
    if (collectionsResult.list && collectionsResult.list.length > 0) {
      logger.warn(`Service: Material has associated collections: ${material.name}, count: ${collectionsResult.list.length}`);
      return {
        success: false,
        errors: [{ message: `该材质下还有 ${collectionsResult.list.length} 个藏品，无法删除` }],
        code: 400
      };
    }
    
    try {
      const deleted = Material.delete(id);
      
      if (!deleted) {
        return {
          success: false,
          errors: [{ message: '删除材质失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Material deleted successfully: ${id}`);
      
      return {
        success: true,
        data: null,
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error deleting material: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '删除材质失败' }],
        code: 500
      };
    }
  },

  getMaterialNames() {
    logger.info('Service: Getting material names');
    
    try {
      const names = Material.getUniqueMaterialNames();
      
      return {
        success: true,
        data: names,
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error getting material names: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '获取材质名称列表失败' }],
        code: 500
      };
    }
  }
};

module.exports = materialService;
