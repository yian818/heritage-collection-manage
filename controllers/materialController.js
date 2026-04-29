const Material = require('../models/Material');
const Collection = require('../models/Collection');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');

const materialController = {
  createMaterial: async (req, res) => {
    try {
      const { name, description } = req.body;
      
      const existingMaterial = Material.findByName(name);
      if (existingMaterial) {
        return res.status(400).json(ApiResponse.validationError([
          { field: 'name', message: '材质名称已存在' }
        ], '创建材质失败'));
      }
      
      const material = Material.create({ name, description });
      
      logger.info(`Material created successfully: ${material.id}`);
      return res.status(201).json(ApiResponse.created(material.toJSON(), '材质创建成功'));
    } catch (error) {
      logger.error(`Error creating material: ${error.message}`);
      return res.status(500).json(ApiResponse.error('创建材质失败，请稍后重试', 500));
    }
  },

  getAllMaterials: async (req, res) => {
    try {
      const materials = Material.findAll();
      return res.status(200).json(ApiResponse.success(
        materials.map(m => m.toJSON()),
        '获取材质列表成功'
      ));
    } catch (error) {
      logger.error(`Error getting materials: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取材质列表失败，请稍后重试', 500));
    }
  },

  getMaterialById: async (req, res) => {
    try {
      const { id } = req.params;
      const material = Material.findById(id);
      
      if (!material) {
        return res.status(404).json(ApiResponse.notFound('材质不存在', { id }));
      }
      
      return res.status(200).json(ApiResponse.success(material.toJSON(), '获取材质详情成功'));
    } catch (error) {
      logger.error(`Error getting material: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取材质详情失败，请稍后重试', 500));
    }
  },

  updateMaterial: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description } = req.body;
      
      if (name) {
        const existingMaterial = Material.findByName(name);
        if (existingMaterial && existingMaterial.id !== id) {
          return res.status(400).json(ApiResponse.validationError([
            { field: 'name', message: '材质名称已存在' }
          ], '更新材质失败'));
        }
      }
      
      const material = Material.update(id, { name, description });
      
      if (!material) {
        return res.status(404).json(ApiResponse.notFound('材质不存在', { id }));
      }
      
      logger.info(`Material updated successfully: ${id}`);
      return res.status(200).json(ApiResponse.success(material.toJSON(), '材质更新成功'));
    } catch (error) {
      logger.error(`Error updating material: ${error.message}`);
      return res.status(500).json(ApiResponse.error('更新材质失败，请稍后重试', 500));
    }
  },

  deleteMaterial: async (req, res) => {
    try {
      const { id } = req.params;
      const material = Material.findById(id);
      
      if (!material) {
        return res.status(404).json(ApiResponse.notFound('材质不存在', { id }));
      }
      
      const collections = Collection.findAll({ material: material.name });
      if (collections.list.length > 0) {
        return res.status(400).json(ApiResponse.validationError([
          { message: `该材质下还有 ${collections.list.length} 个藏品，无法删除` }
        ], '删除材质失败'));
      }
      
      const deleted = Material.delete(id);
      
      if (!deleted) {
        return res.status(404).json(ApiResponse.notFound('材质不存在', { id }));
      }
      
      logger.info(`Material deleted successfully: ${id}`);
      return res.status(200).json(ApiResponse.success(null, '材质删除成功'));
    } catch (error) {
      logger.error(`Error deleting material: ${error.message}`);
      return res.status(500).json(ApiResponse.error('删除材质失败，请稍后重试', 500));
    }
  },

  getMaterialNames: async (req, res) => {
    try {
      const names = Material.getUniqueMaterialNames();
      return res.status(200).json(ApiResponse.success(names, '获取材质名称列表成功'));
    } catch (error) {
      logger.error(`Error getting material names: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取材质名称列表失败，请稍后重试', 500));
    }
  }
};

module.exports = materialController;
