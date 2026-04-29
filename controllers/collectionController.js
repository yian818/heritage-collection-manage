const Collection = require('../models/Collection');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');
const path = require('path');

const collectionController = {
  createCollection: async (req, res) => {
    try {
      const collectionData = req.body;
      const collection = Collection.create(collectionData);
      
      logger.info(`Collection created successfully: ${collection.id}`);
      return res.status(201).json(ApiResponse.created(collection.toJSON(), '藏品创建成功'));
    } catch (error) {
      logger.error(`Error creating collection: ${error.message}`);
      return res.status(500).json(ApiResponse.error('创建藏品失败，请稍后重试', 500));
    }
  },

  getAllCollections: async (req, res) => {
    try {
      const { yearStart, yearEnd, material, keyword, page, pageSize, sortBy, sortOrder } = req.query;
      
      const options = {};
      if (yearStart) options.yearStart = parseInt(yearStart);
      if (yearEnd) options.yearEnd = parseInt(yearEnd);
      if (material) options.material = material;
      if (keyword) options.keyword = keyword;
      if (page) options.page = parseInt(page);
      if (pageSize) options.pageSize = parseInt(pageSize);
      if (sortBy) options.sortBy = sortBy;
      if (sortOrder) options.sortOrder = sortOrder;

      const result = Collection.findAll(options);
      
      return res.status(200).json(ApiResponse.paginated(
        result.list.map(c => c.toJSON()),
        result.pagination,
        '获取藏品列表成功'
      ));
    } catch (error) {
      logger.error(`Error getting collections: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取藏品列表失败，请稍后重试', 500));
    }
  },

  getCollectionById: async (req, res) => {
    try {
      const { id } = req.params;
      const collection = Collection.findById(id);
      
      if (!collection) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }
      
      return res.status(200).json(ApiResponse.success(collection.toJSON(), '获取藏品详情成功'));
    } catch (error) {
      logger.error(`Error getting collection: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取藏品详情失败，请稍后重试', 500));
    }
  },

  updateCollection: async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      const collection = Collection.update(id, updateData);
      
      if (!collection) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }
      
      logger.info(`Collection updated successfully: ${id}`);
      return res.status(200).json(ApiResponse.success(collection.toJSON(), '藏品更新成功'));
    } catch (error) {
      logger.error(`Error updating collection: ${error.message}`);
      return res.status(500).json(ApiResponse.error('更新藏品失败，请稍后重试', 500));
    }
  },

  deleteCollection: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = Collection.delete(id);
      
      if (!deleted) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }
      
      logger.info(`Collection deleted successfully: ${id}`);
      return res.status(200).json(ApiResponse.success(null, '藏品删除成功'));
    } catch (error) {
      logger.error(`Error deleting collection: ${error.message}`);
      return res.status(500).json(ApiResponse.error('删除藏品失败，请稍后重试', 500));
    }
  },

  archiveCollection: async (req, res) => {
    try {
      const { id } = req.params;
      const collection = Collection.archive(id);
      
      if (!collection) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }
      
      logger.info(`Collection archived successfully: ${id}`);
      return res.status(200).json(ApiResponse.success(collection.toJSON(), '藏品归档成功'));
    } catch (error) {
      logger.error(`Error archiving collection: ${error.message}`);
      return res.status(500).json(ApiResponse.error('归档藏品失败，请稍后重试', 500));
    }
  },

  uploadImage: async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!req.file) {
        return res.status(400).json(ApiResponse.validationError([
          { message: '请选择要上传的图片文件' }
        ], '图片上传失败'));
      }

      const collection = Collection.findById(id);
      if (!collection) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }

      const imagePath = `/uploads/${req.file.filename}`;
      const updatedCollection = Collection.addImage(id, imagePath);
      
      logger.info(`Image uploaded to collection: ${id}, path: ${imagePath}`);
      return res.status(200).json(ApiResponse.success({
        imagePath,
        collection: updatedCollection.toJSON()
      }, '图片上传成功'));
    } catch (error) {
      logger.error(`Error uploading image: ${error.message}`);
      return res.status(500).json(ApiResponse.error('上传图片失败，请稍后重试', 500));
    }
  },

  removeImage: async (req, res) => {
    try {
      const { id, imagePath } = req.params;
      
      const collection = Collection.findById(id);
      if (!collection) {
        return res.status(404).json(ApiResponse.notFound('藏品不存在', { id }));
      }

      if (!collection.images || !collection.images.includes(decodeURIComponent(imagePath))) {
        return res.status(404).json(ApiResponse.notFound('图片不存在', { imagePath }));
      }

      const updatedCollection = Collection.removeImage(id, decodeURIComponent(imagePath));
      
      logger.info(`Image removed from collection: ${id}, path: ${imagePath}`);
      return res.status(200).json(ApiResponse.success(updatedCollection.toJSON(), '图片删除成功'));
    } catch (error) {
      logger.error(`Error removing image: ${error.message}`);
      return res.status(500).json(ApiResponse.error('删除图片失败，请稍后重试', 500));
    }
  },

  getCollectionStats: async (req, res) => {
    try {
      const stats = Collection.getStats();
      return res.status(200).json(ApiResponse.success(stats, '获取统计信息成功'));
    } catch (error) {
      logger.error(`Error getting collection stats: ${error.message}`);
      return res.status(500).json(ApiResponse.error('获取统计信息失败，请稍后重试', 500));
    }
  }
};

module.exports = collectionController;
