const ErrorCode = {
  SUCCESS: {
    code: 0,
    message: '操作成功',
    level: 'info'
  },

  PARAMETER_ERROR: {
    code: 10000,
    message: '参数错误',
    level: 'warn'
  },
  PARAMETER_MISSING: {
    code: 10001,
    message: '缺少必要参数',
    level: 'warn'
  },
  PARAMETER_INVALID: {
    code: 10002,
    message: '参数格式无效',
    level: 'warn'
  },
  PARAMETER_RANGE: {
    code: 10003,
    message: '参数超出有效范围',
    level: 'warn'
  },
  PARAMETER_TYPE: {
    code: 10004,
    message: '参数类型错误',
    level: 'warn'
  },
  PARAMETER_LENGTH: {
    code: 10005,
    message: '参数长度不符合要求',
    level: 'warn'
  },
  PARAMETER_FORMAT: {
    code: 10006,
    message: '参数格式错误',
    level: 'warn'
  },
  JSON_PARSE_ERROR: {
    code: 10007,
    message: 'JSON格式解析错误',
    level: 'warn'
  },
  REQUEST_TOO_LARGE: {
    code: 10008,
    message: '请求体过大',
    level: 'warn'
  },

  AUTH_ERROR: {
    code: 20000,
    message: '认证失败',
    level: 'warn'
  },
  AUTH_TOKEN_MISSING: {
    code: 20001,
    message: '缺少认证令牌',
    level: 'warn'
  },
  AUTH_TOKEN_INVALID: {
    code: 20002,
    message: '令牌无效',
    level: 'warn'
  },
  AUTH_TOKEN_EXPIRED: {
    code: 20003,
    message: '令牌已过期',
    level: 'warn'
  },
  PERMISSION_DENIED: {
    code: 20004,
    message: '权限不足',
    level: 'warn'
  },

  BUSINESS_ERROR: {
    code: 30000,
    message: '业务逻辑错误',
    level: 'warn'
  },

  COLLECTION_ERROR: {
    code: 31000,
    message: '藏品操作错误',
    level: 'warn'
  },
  COLLECTION_NOT_FOUND: {
    code: 31001,
    message: '藏品不存在',
    level: 'warn'
  },
  COLLECTION_DUPLICATE: {
    code: 31002,
    message: '藏品信息已存在，请勿重复录入',
    level: 'warn'
  },
  COLLECTION_ALREADY_ARCHIVED: {
    code: 31003,
    message: '藏品已归档',
    level: 'warn'
  },
  COLLECTION_ARCHIVED_CANNOT_MODIFY: {
    code: 31004,
    message: '已归档的藏品无法修改',
    level: 'warn'
  },
  COLLECTION_HAS_IMAGES: {
    code: 31005,
    message: '藏品存在关联影像，无法直接删除',
    level: 'warn'
  },
  COLLECTION_UNIQUE_CODE_DUPLICATE: {
    code: 31006,
    message: '藏品唯一编号已存在',
    level: 'warn'
  },

  MATERIAL_ERROR: {
    code: 32000,
    message: '材质操作错误',
    level: 'warn'
  },
  MATERIAL_NOT_FOUND: {
    code: 32001,
    message: '材质不存在',
    level: 'warn'
  },
  MATERIAL_DUPLICATE: {
    code: 32002,
    message: '材质名称已存在',
    level: 'warn'
  },
  MATERIAL_IN_USE: {
    code: 32003,
    message: '材质正在被使用，无法删除',
    level: 'warn'
  },

  IMAGE_ERROR: {
    code: 33000,
    message: '图片操作错误',
    level: 'warn'
  },
  IMAGE_NOT_FOUND: {
    code: 33001,
    message: '图片不存在',
    level: 'warn'
  },
  IMAGE_UPLOAD_FAILED: {
    code: 33002,
    message: '图片上传失败',
    level: 'warn'
  },
  IMAGE_TYPE_NOT_ALLOWED: {
    code: 33003,
    message: '不支持的图片格式',
    level: 'warn'
  },
  IMAGE_SIZE_EXCEEDED: {
    code: 33004,
    message: '图片大小超过限制',
    level: 'warn'
  },
  IMAGE_DELETE_FAILED: {
    code: 33005,
    message: '图片删除失败',
    level: 'warn'
  },

  FILE_ERROR: {
    code: 40000,
    message: '文件操作错误',
    level: 'error'
  },
  FILE_NOT_FOUND: {
    code: 40001,
    message: '文件不存在',
    level: 'error'
  },
  FILE_READ_ERROR: {
    code: 40002,
    message: '文件读取失败',
    level: 'error'
  },
  FILE_WRITE_ERROR: {
    code: 40003,
    message: '文件写入失败',
    level: 'error'
  },
  FILE_PERMISSION_DENIED: {
    code: 40004,
    message: '文件权限不足',
    level: 'error'
  },
  FILE_LOCKED: {
    code: 40005,
    message: '文件被锁定，请稍后重试',
    level: 'error'
  },
  FILE_CORRUPTED: {
    code: 40006,
    message: '文件数据损坏',
    level: 'error'
  },
  DISK_FULL: {
    code: 40007,
    message: '磁盘空间不足',
    level: 'error'
  },
  PATH_TRAVERSAL: {
    code: 40008,
    message: '路径遍历攻击检测',
    level: 'error'
  },

  SYSTEM_ERROR: {
    code: 50000,
    message: '系统内部错误',
    level: 'error'
  },
  INTERNAL_ERROR: {
    code: 50001,
    message: '服务器内部错误',
    level: 'error'
  },
  SERVICE_UNAVAILABLE: {
    code: 50002,
    message: '服务暂时不可用',
    level: 'error'
  },
  TIMEOUT_ERROR: {
    code: 50003,
    message: '操作超时',
    level: 'error'
  },
  MEMORY_EXCEEDED: {
    code: 50004,
    message: '内存使用超出限制',
    level: 'error'
  },
  CONCURRENT_CONFLICT: {
    code: 50005,
    message: '并发操作冲突，请重试',
    level: 'error'
  },
  RATE_LIMIT_EXCEEDED: {
    code: 50006,
    message: '请求过于频繁，请稍后重试',
    level: 'warn'
  },

  DATABASE_ERROR: {
    code: 60000,
    message: '数据操作错误',
    level: 'error'
  },
  DATA_CONSISTENCY_ERROR: {
    code: 60001,
    message: '数据一致性错误',
    level: 'error'
  },
  DATA_CORRUPTED: {
    code: 60002,
    message: '数据损坏',
    level: 'error'
  },
  TRANSACTION_ERROR: {
    code: 60003,
    message: '事务操作失败',
    level: 'error'
  }
};

function createError(errorCode, customMessage = null, data = null) {
  return {
    code: errorCode.code,
    message: customMessage || errorCode.message,
    level: errorCode.level,
    data,
    timestamp: new Date().toISOString()
  };
}

function isParameterError(code) {
  return code >= 10000 && code < 20000;
}

function isAuthError(code) {
  return code >= 20000 && code < 30000;
}

function isBusinessError(code) {
  return code >= 30000 && code < 40000;
}

function isFileError(code) {
  return code >= 40000 && code < 50000;
}

function isSystemError(code) {
  return code >= 50000 && code < 60000;
}

function isDatabaseError(code) {
  return code >= 60000 && code < 70000;
}

function getHttpStatusCode(errorCode) {
  const code = typeof errorCode === 'object' ? errorCode.code : errorCode;
  
  if (code === 0) return 200;
  if (isParameterError(code)) return 400;
  if (code === 20001 || code === 20002 || code === 20003) return 401;
  if (code === 20004) return 403;
  if (code === 31001 || code === 32001 || code === 33001) return 404;
  if (isBusinessError(code)) return 400;
  if (code === 50006) return 429;
  if (code === 40007) return 507;
  if (code === 50002) return 503;
  if (code === 50003) return 504;
  
  if (isSystemError(code) || isFileError(code) || isDatabaseError(code)) return 500;
  
  return 500;
}

module.exports = {
  ErrorCode,
  createError,
  isParameterError,
  isAuthError,
  isBusinessError,
  isFileError,
  isSystemError,
  isDatabaseError,
  getHttpStatusCode
};
