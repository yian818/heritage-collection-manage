const express = require('express');
const materialController = require('../controllers/materialController');
const Joi = require('joi');

const router = express.Router();

router.get('/names', materialController.getMaterialNames);

router.get('/', materialController.getAllMaterials);

router.get('/:id', materialController.getMaterialById);

router.post('/', (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().required().min(1).max(100).trim()
      .messages({
        'string.base': '材质名称必须是字符串',
        'string.empty': '材质名称不能为空',
        'string.min': '材质名称至少需要1个字符',
        'string.max': '材质名称不能超过100个字符',
        'any.required': '材质名称是必填项'
      }),
    description: Joi.string().allow('').max(500).trim()
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述不能超过500个字符'
      })
  });

  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    const ApiResponse = require('../utils/response');
    return res.status(400).json(ApiResponse.validationError(errors));
  }
  next();
}, materialController.createMaterial);

router.put('/:id', (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(1).max(100).trim()
      .messages({
        'string.base': '材质名称必须是字符串',
        'string.empty': '材质名称不能为空',
        'string.min': '材质名称至少需要1个字符',
        'string.max': '材质名称不能超过100个字符'
      }),
    description: Joi.string().allow('').max(500).trim()
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述不能超过500个字符'
      })
  }).min(1);

  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    const ApiResponse = require('../utils/response');
    return res.status(400).json(ApiResponse.validationError(errors));
  }
  next();
}, materialController.updateMaterial);

router.delete('/:id', materialController.deleteMaterial);

module.exports = router;
