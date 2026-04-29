const Collection = require('../models/Collection');
const logger = require('../utils/logger');
const imageUtils = require('../utils/image-utils');
const { ErrorCode, createError, getHttpStatusCode } = require('../utils/error-codes');

const imageService = {
  wrapError(error) {
    if (error.code && error.message && error.level) {
      return {
        success: false,
        error: error,
        code: getHttpStatusCode(error)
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
    
    return {
      success: false,
      error: createError(ErrorCode.IMAGE_ERROR, error.message),
      code: 500
    };
  },

  uploadImage(collectionId, file) {
    logger.info(`Service: Uploading image for collection: ${collectionId}`);
    
    if (!collectionId || typeof collectionId !== 'string' || collectionId.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    if (!file) {
      logger.warn('Service: No file provided for upload');
      return {
        success: false,
        errors: [{ message: '请选择要上传的图片文件', errorCode: ErrorCode.PARAMETER_MISSING }],
        code: 400
      };
    }
    
    const collection = Collection.findById(collectionId);
    if (!collection) {
      logger.warn(`Service: Collection not found for image upload: ${collectionId}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
        code: 404
      };
    }
    
    const imagePath = `/uploads/${file.filename}`;
    
    const pathValidation = imageUtils.validateImagePath(imagePath);
    if (!pathValidation.valid) {
      logger.warn(`Service: Invalid image path: ${pathValidation.reason}`);
      return {
        success: false,
        errors: [{ message: pathValidation.reason, errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    try {
      const updatedCollection = Collection.addImage(collectionId, pathValidation.normalizedPath);
      
      if (!updatedCollection) {
        return {
          success: false,
          errors: [{ message: '添加图片失败', errorCode: ErrorCode.IMAGE_UPLOAD_FAILED }],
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
      logger.error(`Service: Error uploading image: ${error.message}`, { stack: error.stack });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message, errorCode: wrapped.error }],
        code: wrapped.code
      };
    }
  },

  removeImage(collectionId, imagePathParam) {
    logger.info(`Service: Removing image from collection: ${collectionId}, path: ${imagePathParam}`);
    
    if (!collectionId || typeof collectionId !== 'string' || collectionId.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'id', message: '无效的藏品ID', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    if (!imagePathParam || typeof imagePathParam !== 'string' || imagePathParam.trim() === '') {
      return {
        success: false,
        errors: [{ field: 'imagePath', message: '无效的图片路径', errorCode: ErrorCode.PARAMETER_INVALID }],
        code: 400
      };
    }
    
    const decodedImagePath = decodeURIComponent(imagePathParam);
    
    const collection = Collection.findById(collectionId);
    if (!collection) {
      logger.warn(`Service: Collection not found for image removal: ${collectionId}`);
      return {
        success: false,
        errors: [{ message: '藏品不存在', errorCode: ErrorCode.COLLECTION_NOT_FOUND }],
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
        errors: [{ message: '图片不存在', errorCode: ErrorCode.IMAGE_NOT_FOUND }],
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
          errors: [{ message: '移除图片失败', errorCode: ErrorCode.IMAGE_DELETE_FAILED }],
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
      logger.error(`Service: Error removing image: ${error.message}`, { stack: error.stack });
      
      const wrapped = this.wrapError(error);
      return {
        success: false,
        errors: [{ message: wrapped.error.message, errorCode: wrapped.error }],
        code: wrapped.code
      };
    }
  },

  validateImageFile(file) {
    if (!file) {
      return { valid: false, reason: '没有上传文件', errorCode: ErrorCode.PARAMETER_MISSING };
    }
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];
    if (!allowedTypes.includes(file.mimetype)) {
      logger.warn(`Service: Invalid image type: ${file.mimetype}`);
      return { valid: false, reason: '不支持的文件类型，仅支持 JPEG、PNG、GIF、WebP、BMP 格式', errorCode: ErrorCode.IMAGE_TYPE_NOT_ALLOWED };
    }
    
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      logger.warn(`Service: Image file too large: ${file.size} bytes`);
      return { valid: false, reason: '文件大小不能超过 5MB', errorCode: ErrorCode.IMAGE_SIZE_EXCEEDED };
    }
    
    return { valid: true };
  }
};

module.exports = imageService;
