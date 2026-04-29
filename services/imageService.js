const Collection = require('../models/Collection');
const logger = require('../utils/logger');
const imageUtils = require('../utils/image-utils');
const security = require('../utils/security');

const imageService = {
  uploadImage(collectionId, file) {
    logger.info(`Service: Uploading image for collection: ${collectionId}`);
    
    if (!collectionId || typeof collectionId !== 'string' || collectionId.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    if (!file) {
      logger.warn('Service: No file provided for upload');
      return {
        success: false,
        errors: [{ message: '请选择要上传的图片文件' }],
        code: 400
      };
    }
    
    const collection = Collection.findById(collectionId);
    if (!collection) {
      logger.warn(`Service: Collection not found for image upload: ${collectionId}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在' }],
        code: 404
      };
    }
    
    const imagePath = `/uploads/${file.filename}`;
    
    const pathValidation = imageUtils.validateImagePath(imagePath);
    if (!pathValidation.valid) {
      logger.warn(`Service: Invalid image path: ${pathValidation.reason}`);
      return {
        success: false,
        errors: [{ message: pathValidation.reason }],
        code: 400
      };
    }
    
    try {
      const updatedCollection = Collection.addImage(collectionId, pathValidation.normalizedPath);
      
      if (!updatedCollection) {
        return {
          success: false,
          errors: [{ message: '添加图片失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Image uploaded successfully for collection: ${collectionId}, path: ${pathValidation.normalizedPath}`);
      
      return {
        success: true,
        data: {
          imagePath: pathValidation.normalizedPath,
          collection: updatedCollection.toJSON()
        },
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error uploading image: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '上传图片失败' }],
        code: 500
      };
    }
  },

  removeImage(collectionId, imagePathParam) {
    logger.info(`Service: Removing image from collection: ${collectionId}, path: ${imagePathParam}`);
    
    if (!collectionId || typeof collectionId !== 'string' || collectionId.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID' }],
        code: 400
      };
    }
    
    if (!imagePathParam || typeof imagePathParam !== 'string' || imagePathParam.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'imagePath', message: '无效的图片路径' }],
        code: 400
      };
    }
    
    const decodedImagePath = decodeURIComponent(imagePathParam);
    
    const collection = Collection.findById(collectionId);
    if (!collection) {
      logger.warn(`Service: Collection not found for image removal: ${collectionId}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在' }],
        code: 404
      };
    }
    
    const normalizedPath = imageUtils.normalizeImagePath(decodedImagePath);
    
    let foundImage = null;
    if (collection.images && Array.isArray(collection.images)) {
      for (const img of collection.images) {
        const normalizedImg = imageUtils.normalizeImagePath(img);
        if (normalizedImg === normalizedPath || img === decodedImagePath || img === normalizedPath) {
          foundImage = img;
          break;
        }
      }
    }
    
    if (!foundImage) {
      logger.warn(`Service: Image not found in collection: ${collectionId}, path: ${decodedImagePath}`);
      return {
        success: false,
        errors: [{ message: '图片不存在' }],
        code: 404
      };
    }
    
    const fileDeleted = imageUtils.deleteImageFile(foundImage);
    if (!fileDeleted) {
      logger.warn(`Service: Failed to delete physical image file: ${foundImage}`);
    }
    
    try {
      const updatedCollection = Collection.removeImage(collectionId, foundImage);
      
      if (!updatedCollection) {
        return {
          success: false,
          errors: [{ message: '移除图片失败' }],
          code: 500
        };
      }
      
      logger.info(`Service: Image removed successfully from collection: ${collectionId}`);
      
      return {
        success: true,
        data: updatedCollection.toJSON(),
        code: 200
      };
    } catch (error) {
      logger.error(`Service: Error removing image: ${error.message}`, error.stack);
      return {
        success: false,
        errors: [{ message: '删除图片失败' }],
        code: 500
      };
    }
  },

  validateImageFile(file) {
    if (!file) {
      return { valid: false, reason: '没有上传文件' };
    }
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];
    if (!allowedTypes.includes(file.mimetype)) {
      logger.warn(`Service: Invalid image type: ${file.mimetype}`);
      return { valid: false, reason: '不支持的文件类型，仅支持 JPEG、PNG、GIF、WebP、BMP 格式' };
    }
    
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      logger.warn(`Service: Image file too large: ${file.size} bytes`);
      return { valid: false, reason: '文件大小不能超过 5MB' };
    }
    
    return { valid: true };
  }
};

module.exports = imageService;
