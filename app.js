const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const logger = require('./utils/logger');
const ApiResponse = require('./utils/response');

const collectionsRouter = require('./routes/collections');
const materialsRouter = require('./routes/materials');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.originalUrl} - ${req.ip}`);
  next();
});

app.use('/api/collections', collectionsRouter);
app.use('/api/materials', materialsRouter);

app.get('/api/health', (req, res) => {
  res.json(ApiResponse.success({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  }, '服务运行正常'));
});

app.use('*', (req, res) => {
  res.status(404).json(ApiResponse.notFound('请求的资源不存在'));
});

app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, err.stack);
  
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json(ApiResponse.validationError(
      [{ message: '请求体JSON格式错误' }],
      '请求参数错误'
    ));
  }
  
  res.status(500).json(ApiResponse.error('服务器内部错误，请稍后重试', 500));
});

const PORT = config.port;

app.listen(PORT, () => {
  logger.info(`非遗手作藏品管理服务已启动`);
  logger.info(`服务地址: http://localhost:${PORT}`);
  logger.info(`API文档: 
    - GET  /api/health                - 健康检查
    - GET  /api/collections           - 获取藏品列表（支持年代筛选、材质筛选、关键词搜索、分页）
    - POST /api/collections           - 登记藏品信息
    - GET  /api/collections/:id       - 获取藏品详情
    - PUT  /api/collections/:id       - 更新藏品信息
    - DELETE /api/collections/:id     - 删除藏品
    - POST /api/collections/:id/archive - 归档藏品
    - POST /api/collections/:id/images - 上传藏品影像
    - DELETE /api/collections/:id/images/:imagePath - 删除藏品影像
    - GET  /api/collections/stats     - 获取藏品统计信息
    - GET  /api/materials              - 获取材质标签列表
    - POST /api/materials              - 创建材质标签
    - GET  /api/materials/names        - 获取材质名称列表
    - GET  /api/materials/:id          - 获取材质详情
    - PUT  /api/materials/:id          - 更新材质标签
    - DELETE /api/materials/:id        - 删除材质标签`);
});

module.exports = app;
