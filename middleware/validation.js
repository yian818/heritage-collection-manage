const Joi = require('joi');
const ApiResponse = require('../utils/response');
const logger = require('../utils/logger');

const schemas = {
  collectionCreate: Joi.object({
    name: Joi.string().required().min(1).max(200).trim()
      .messages({
        'string.base': '藏品名称必须是字符串',
        'string.empty': '藏品名称不能为空',
        'string.min': '藏品名称至少需要1个字符',
        'string.max': '藏品名称不能超过200个字符',
        'any.required': '藏品名称是必填项'
      }),
    description: Joi.string().allow('').max(2000).trim()
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述不能超过2000个字符'
      }),
    material: Joi.string().required().min(1).max(100).trim()
      .messages({
        'string.base': '材质必须是字符串',
        'string.empty': '材质不能为空',
        'string.min': '材质至少需要1个字符',
        'string.max': '材质不能超过100个字符',
        'any.required': '材质是必填项'
      }),
    collectionYear: Joi.number().integer().min(1000).max(new Date().getFullYear())
      .messages({
        'number.base': '收藏年代必须是数字',
        'number.integer': '收藏年代必须是整数',
        'number.min': '收藏年代年份不能小于1000',
        'number.max': '收藏年代年份不能超过当前年份'
      }),
    origin: Joi.string().allow('').max(100).trim()
      .messages({
        'string.base': '产地必须是字符串',
        'string.max': '产地不能超过100个字符'
      }),
    artist: Joi.string().allow('').max(100).trim()
      .messages({
        'string.base': '艺术家必须是字符串',
        'string.max': '艺术家不能超过100个字符'
      }),
    tags: Joi.array().items(Joi.string().trim().max(50))
      .messages({
        'array.base': '标签必须是数组格式',
        'string.max': '单个标签不能超过50个字符'
      })
  }),

  collectionUpdate: Joi.object({
    name: Joi.string().min(1).max(200).trim()
      .messages({
        'string.base': '藏品名称必须是字符串',
        'string.empty': '藏品名称不能为空',
        'string.min': '藏品名称至少需要1个字符',
        'string.max': '藏品名称不能超过200个字符'
      }),
    description: Joi.string().allow('').max(2000).trim()
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述不能超过2000个字符'
      }),
    material: Joi.string().min(1).max(100).trim()
      .messages({
        'string.base': '材质必须是字符串',
        'string.empty': '材质不能为空',
        'string.min': '材质至少需要1个字符',
        'string.max': '材质不能超过100个字符'
      }),
    collectionYear: Joi.number().integer().min(1000).max(new Date().getFullYear())
      .messages({
        'number.base': '收藏年代必须是数字',
        'number.integer': '收藏年代必须是整数',
        'number.min': '收藏年代年份不能小于1000',
        'number.max': '收藏年代年份不能超过当前年份'
      }),
    origin: Joi.string().allow('').max(100).trim()
      .messages({
        'string.base': '产地必须是字符串',
        'string.max': '产地不能超过100个字符'
      }),
    artist: Joi.string().allow('').max(100).trim()
      .messages({
        'string.base': '艺术家必须是字符串',
        'string.max': '艺术家不能超过100个字符'
      }),
    tags: Joi.array().items(Joi.string().trim().max(50))
      .messages({
        'array.base': '标签必须是数组格式',
        'string.max': '单个标签不能超过50个字符'
      })
  }).min(1),

  queryParams: Joi.object({
    yearStart: Joi.number().integer().min(1000).max(new Date().getFullYear())
      .messages({
        'number.base': '起始年份必须是数字',
        'number.integer': '起始年份必须是整数',
        'number.min': '起始年份不能小于1000',
        'number.max': '起始年份不能超过当前年份'
      }),
    yearEnd: Joi.number().integer().min(1000).max(new Date().getFullYear())
      .messages({
        'number.base': '结束年份必须是数字',
        'number.integer': '结束年份必须是整数',
        'number.min': '结束年份不能小于1000',
        'number.max': '结束年份不能超过当前年份'
      }),
    material: Joi.string().trim()
      .messages({
        'string.base': '材质筛选必须是字符串'
      }),
    keyword: Joi.string().trim()
      .messages({
        'string.base': '关键词必须是字符串'
      }),
    page: Joi.number().integer().min(1).default(1)
      .messages({
        'number.base': '页码必须是数字',
        'number.integer': '页码必须是整数',
        'number.min': '页码不能小于1'
      }),
    pageSize: Joi.number().integer().min(1).max(100).default(10)
      .messages({
        'number.base': '每页数量必须是数字',
        'number.integer': '每页数量必须是整数',
        'number.min': '每页数量不能小于1',
        'number.max': '每页数量不能超过100'
      })
  })
};

const validate = (schema, type = 'body') => {
  return (req, res, next) => {
    const data = type === 'body' ? req.body : req.query;
    const { error } = schemas[schema].validate(data, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      logger.warn(`Validation error: ${JSON.stringify(errors)}`);
      return res.status(400).json(ApiResponse.validationError(errors));
    }
    
    next();
  };
};

module.exports = validate;
