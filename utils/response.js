const logger = require('./logger');

class ApiResponse {
  static success(data = null, message = '操作成功') {
    logger.info(`API Success: ${message}`);
    return {
      code: 200,
      status: 'success',
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }

  static error(message = '操作失败', code = 500, data = null) {
    logger.error(`API Error: ${message} (code: ${code})`);
    return {
      code,
      status: 'error',
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }

  static validationError(errors, message = '参数校验失败') {
    logger.warn(`Validation Error: ${message}`);
    return {
      code: 400,
      status: 'error',
      message,
      data: errors,
      timestamp: new Date().toISOString()
    };
  }

  static notFound(message = '资源不存在', data = null) {
    logger.warn(`Not Found: ${message}`);
    return {
      code: 404,
      status: 'error',
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }

  static created(data = null, message = '创建成功') {
    logger.info(`Created: ${message}`);
    return {
      code: 201,
      status: 'success',
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }

  static paginated(data, pagination, message = '获取成功') {
    logger.info(`Paginated Query: ${message}`);
    return {
      code: 200,
      status: 'success',
      message,
      data: {
        list: data,
        pagination
      },
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = ApiResponse;
