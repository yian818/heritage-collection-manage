const multer = require('multer');
const path = require('path');
const config = require('../config');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');
const fs = require('fs');

const uploadDir = config.uploads.path;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  logger.info(`Created upload directory: ${uploadDir}`);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(file.originalname);
    const filename = `img_${timestamp}_${randomStr}${ext}`;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  if (config.uploads.allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`不支持的文件类型: ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.uploads.maxSize
  },
  fileFilter: fileFilter
});

const uploadMiddleware = (fieldName = 'image') => {
  return (req, res, next) => {
    const uploadSingle = upload.single(fieldName);
    
    uploadSingle(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          logger.error(`File size exceeds limit: ${err.message}`);
          return res.status(400).json(ApiResponse.validationError(
            [{ message: `文件大小不能超过 ${config.uploads.maxSize / 1024 / 1024}MB` }],
            '文件上传失败'
          ));
        }
        logger.error(`Validation error: ${err.message}`);
        return res.status(400).json(ApiResponse.validationError(
          [{ message: err.message }],
          '文件上传失败'
        ));
      } else if (err) {
        logger.error(`Upload error: ${err.message}`);
        return res.status(400).json(ApiResponse.validationError(
          [{ message: err.message }],
          '文件上传失败'
        ));
      }
      next();
    });
  };
};

module.exports = uploadMiddleware;
