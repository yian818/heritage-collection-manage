const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const logger = require('./utils/logger');
const ApiResponse = require('./utils/response');

const collectionsRouter = require('./routes/collections');
const materialsRouter = require('./routes/materials');

const app = express();

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', {
    error: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString()
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', {
    reason: reason ? reason.message || String(reason) : 'Unknown',
    stack: reason ? reason.stack : null,
    timestamp: new Date().toISOString()
  });
});

app.use(cors());

app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf, encoding) => {
    try {
      JSON.parse(buf);
    } catch (e) {
      logger.warn('Invalid JSON body received', {
        ip: req.ip,
        method: req.method,
        path: req.path,
        error: e.message
      });
      const err = new Error('Invalid JSON');
      err.status = 400;
      err.type = 'entity.parse.failed';
      throw err;
    }
  }
}));

app.use(express.urlencoded({ 
  extended: true,
  limit: '10mb'
}));

app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  req.requestId = requestId;
  
  const startTime = Date.now();
  req.startTime = startTime;
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.info(`[${requestId}] Request completed`, {
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      referer: req.get('Referer')
    });
  });
  
  res.on('close', () => {
    if (!res.headersSent) {
      const duration = Date.now() - startTime;
      logger.warn(`[${requestId}] Request closed prematurely`, {
        method: req.method,
        path: req.originalUrl,
        ip: req.ip,
        duration: `${duration}ms`
      });
    }
  });
  
  next();
});

app.use('/uploads', (req, res, next) => {
  const requestId = req.requestId || 'unknown';
  
  if (req.path.includes('..') || req.path.includes('~')) {
    logger.warn(`[${requestId}] Path traversal attempt detected`, {
      path: req.path,
      ip: req.ip
    });
    return res.status(403).json(ApiResponse.error('访问被拒绝', 403));
  }
  
  next();
}, express.static(path.join(__dirname, 'uploads'), {
  maxAge: '1d',
  etag: true,
  lastModified: true
}));

app.use('/api/collections', collectionsRouter);
app.use('/api/materials', materialsRouter);

app.get('/api/health', (req, res) => {
  const requestId = req.requestId || 'unknown';
  
  logger.info(`[${requestId}] Health check request`);
  
  res.json(ApiResponse.success({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      rss: process.memoryUsage().rss,
      heapTotal: process.memoryUsage().heapTotal,
      heapUsed: process.memoryUsage().heapUsed
    },
    requestId
  }, '服务运行正常'));
});

app.use('*', (req, res) => {
  const requestId = req.requestId || 'unknown';
  
  logger.warn(`[${requestId}] Route not found`, {
    method: req.method,
    path: req.originalUrl,
    ip: req.ip
  });
  
  res.status(404).json(ApiResponse.notFound('请求的资源不存在', {
    path: req.originalUrl,
    method: req.method
  }));
});

app.use((err, req, res, next) => {
  const requestId = req.requestId || 'unknown';
  const startTime = req.startTime || Date.now();
  const duration = Date.now() - startTime;
  
  logger.error(`[${requestId}] Error handler invoked`, {
    error: err.message,
    stack: err.stack,
    method: req.method,
    path: req.originalUrl,
    ip: req.ip,
    duration: `${duration}ms`
  });
  
  if (err.type === 'entity.parse.failed' || 
      (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return res.status(400).json(ApiResponse.validationError(
      [{ field: 'body', message: '请求体JSON格式错误，请检查JSON语法' }],
      '请求参数错误'
    ));
  }
  
  if (err.type === 'entity.too.large') {
    return res.status(413).json(ApiResponse.error(
      '请求体过大，请减少数据量',
      413
    ));
  }
  
  if (err.code === 'ECONNRESET' || err.code === 'EPIPE') {
    return res.status(499).json(ApiResponse.error(
      '客户端连接已断开',
      499
    ));
  }
  
  if (err.name === 'ValidationError') {
    return res.status(400).json(ApiResponse.validationError(
      [{ message: err.message }],
      '参数校验失败'
    ));
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json(ApiResponse.error(
      '未授权访问',
      401
    ));
  }
  
  if (err.name === 'ForbiddenError') {
    return res.status(403).json(ApiResponse.error(
      '访问被禁止',
      403
    ));
  }
  
  if (err.name === 'NotFoundError') {
    return res.status(404).json(ApiResponse.notFound(
      err.message || '资源不存在'
    ));
  }
  
  res.status(500).json(ApiResponse.error(
    '服务器内部错误，请稍后重试',
    500,
    { requestId }
  ));
});

const PORT = config.port;

const server = app.listen(PORT, () => {
  logger.info('========================================');
  logger.info('非遗手作藏品管理服务已启动');
  logger.info(`服务地址: http://localhost:${PORT}`);
  logger.info(`启动时间: ${new Date().toISOString()}`);
  logger.info('========================================');
  logger.info('功能特性:');
  logger.info('  - 藏品唯一标识校验 (uniqueCode + 数据签名)');
  logger.info('  - 重复数据拦截保护');
  logger.info('  - 归档状态保护 (已归档无法修改)');
  logger.info('  - 自定义分级错误码系统');
  logger.info('  - 文件缓存 + 锁机制 + 自动备份');
  logger.info('  - 全局异常捕获 + 优雅停机');
  logger.info('========================================');
  logger.info('API文档:');
  logger.info('  - GET    /api/health                      - 健康检查');
  logger.info('  - GET    /api/collections                 - 获取藏品列表（支持年代筛选、材质筛选、关键词搜索、分页、归档筛选）');
  logger.info('  - POST   /api/collections                 - 登记藏品信息（自动生成唯一标识、重复检测）');
  logger.info('  - GET    /api/collections/stats           - 获取藏品统计信息');
  logger.info('  - GET    /api/collections/check/duplicates- 检查重复数据');
  logger.info('  - GET    /api/collections/code/:uniqueCode- 根据唯一编号查询藏品');
  logger.info('  - POST   /api/collections/repair          - 修复数据文件');
  logger.info('  - GET    /api/collections/:id             - 获取藏品详情');
  logger.info('  - PUT    /api/collections/:id             - 更新藏品信息（已归档保护）');
  logger.info('  - DELETE /api/collections/:id             - 删除藏品');
  logger.info('  - POST   /api/collections/:id/archive     - 归档藏品');
  logger.info('  - POST   /api/collections/:id/unarchive   - 取消归档');
  logger.info('  - POST   /api/collections/:id/images      - 上传藏品影像');
  logger.info('  - DELETE /api/collections/:id/images/:imagePath - 删除藏品影像');
  logger.info('  - GET    /api/materials                    - 获取材质标签列表');
  logger.info('  - POST   /api/materials                    - 创建材质标签');
  logger.info('  - GET    /api/materials/names              - 获取材质名称列表');
  logger.info('  - GET    /api/materials/:id                - 获取材质详情');
  logger.info('  - PUT    /api/materials/:id                - 更新材质标签');
  logger.info('  - DELETE /api/materials/:id                - 删除材质标签');
  logger.info('========================================');
});

server.on('error', (err) => {
  logger.error('Server error:', {
    error: err.message,
    stack: err.stack,
    code: err.code
  });
  
  if (err.code === 'EADDRINUSE') {
    logger.error(`端口 ${PORT} 已被占用，请检查端口占用情况或更换端口`);
    process.exit(1);
  }
  
  if (err.code === 'EACCES') {
    logger.error(`端口 ${PORT} 需要管理员权限，请使用管理员身份运行或更换端口`);
    process.exit(1);
  }
});

server.on('listening', () => {
  const addr = server.address();
  logger.info(`Server listening on ${addr.address}:${addr.port}`);
});

const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}, starting graceful shutdown...`);
  
  server.close(() => {
    logger.info('Server closed successfully');
    process.exit(0);
  });
  
  setTimeout(() => {
    logger.error('Forcefully shutting down after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = app;
