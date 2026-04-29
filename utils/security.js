const logger = require('./logger');

const SENSITIVE_WORDS = [
  '色情', '暴力', '毒品', '赌博', '枪支', '军火', '炸弹',
  '恐怖', '邪教', '迷信', '诈骗', '传销', '走私', '偷渡',
  '卖淫', '嫖娼', '吸毒', '贩毒', '制毒', '售毒',
  '反动', '颠覆', '分裂', '独立', '台独', '港独', '藏独',
  '诋毁', '诽谤', '侮辱', '威胁', '恐吓', '勒索',
  'sex', 'porn', 'drugs', 'gun', 'bomb', 'terror', 'terrorist',
  'violence', 'abuse', 'rape', 'kill', 'murder', 'suicide',
  'scam', 'fraud', 'hack', 'crack', 'pirate', 'illegal',
  '禁运', '管制', '涉密', '机密', '绝密', '隐私',
  '办证', '刻章', '发票', '套现', '洗钱', '避税',
  '代孕', '代考', '代刷', '刷单', '刷钻', '刷信誉',
  '假证', '假票', '假货', '高仿', '精仿', '山寨'
];

const SENSITIVE_TAGS = [
  '色情', '暴力', '毒品', '赌博', '枪支', '管制刀具',
  '邪教', '迷信', '违法', '违规', '禁止', '限制',
  '成人', '情色', '性感', '裸露', '血腥', '恐怖',
  '赌博', '博彩', '彩票', '开奖', '预测', '算命',
  '贷款', '借款', '高利贷', '套现', '提现',
  '办证', '刻章', '发票', '代开', '报销'
];

const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /data:\s*text\/html/gi,
  /expression\s*\(/gi,
  /vbscript:/gi,
  /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
  /<frame\b[^<]*(?:(?!<\/frame>)<[^<]*)*<\/frame>/gi,
  /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
  /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
  /<link\b[^>]*>/gi,
  /<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi,
  /<input\b[^>]*>/gi,
  /<button\b[^<]*(?:(?!<\/button>)<[^<]*)*<\/button>/gi,
  /<select\b[^<]*(?:(?!<\/select>)<[^<]*)*<\/select>/gi,
  /<textarea\b[^<]*(?:(?!<\/textarea>)<[^<]*)*<\/textarea>/gi,
  /ALTER\s+TABLE/gi,
  /CREATE\s+(TABLE|DATABASE|INDEX|VIEW)/gi,
  /DROP\s+(TABLE|DATABASE|INDEX|VIEW)/gi,
  /DELETE\s+FROM/gi,
  /INSERT\s+INTO/gi,
  /UPDATE\s+\w+\s+SET/gi,
  /SELECT\s+.*\s+FROM/gi,
  /UNION\s+(ALL\s+)?SELECT/gi,
  /EXEC\s*\(/gi,
  /EXECUTE\s*\(/gi,
  /xp_cmdshell/gi,
  /sp_/gi,
  /;\s*(DROP|ALTER|CREATE|DELETE|INSERT|UPDATE|SELECT|EXEC|EXECUTE)/gi
];

const SPECIAL_CHARS = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#47;',
  '\\': '&#92;',
  '`': '&#96;',
  '=': '&#61;',
  '(': '&#40;',
  ')': '&#41;',
  '{': '&#123;',
  '}': '&#125;',
  '[': '&#91;',
  ']': '&#93;'
};

const security = {
  escapeHtml(str) {
    if (typeof str !== 'string') return str;
    
    let result = str;
    for (const [char, entity] of Object.entries(SPECIAL_CHARS)) {
      result = result.split(char).join(entity);
    }
    
    return result;
  },

  sanitizeHtml(str) {
    if (typeof str !== 'string') return str;
    
    let result = str;
    
    for (const pattern of DANGEROUS_PATTERNS) {
      result = result.replace(pattern, '[REMOVED]');
    }
    
    return result;
  },

  sanitizeXss(str) {
    if (typeof str !== 'string') return str;
    
    let result = str;
    
    result = this.sanitizeHtml(result);
    
    result = result.replace(/javascript:/gi, '[blocked]');
    result = result.replace(/data:text/gi, '[blocked]');
    result = result.replace(/vbscript:/gi, '[blocked]');
    
    return result;
  },

  sanitizeInput(input, options = { escapeHtml: true, sanitizeXss: true }) {
    if (input === null || input === undefined) return input;
    
    if (typeof input === 'string') {
      let result = input.trim();
      
      if (options.sanitizeXss) {
        result = this.sanitizeXss(result);
      }
      
      if (options.escapeHtml) {
        result = this.escapeHtml(result);
      }
      
      return result;
    }
    
    if (Array.isArray(input)) {
      return input.map(item => this.sanitizeInput(item, options));
    }
    
    if (typeof input === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(input)) {
        sanitized[key] = this.sanitizeInput(value, options);
      }
      return sanitized;
    }
    
    return input;
  },

  containsSensitiveWord(str) {
    if (typeof str !== 'string') return false;
    
    const lowerStr = str.toLowerCase();
    
    for (const word of SENSITIVE_WORDS) {
      if (lowerStr.includes(word.toLowerCase())) {
        logger.warn(`Sensitive word detected: "${word}" in input: "${str}"`);
        return true;
      }
    }
    
    return false;
  },

  containsSensitiveTag(tags) {
    if (!Array.isArray(tags)) return false;
    
    for (const tag of tags) {
      if (typeof tag === 'string') {
        const lowerTag = tag.toLowerCase();
        for (const sensitiveTag of SENSITIVE_TAGS) {
          if (lowerTag.includes(sensitiveTag.toLowerCase())) {
            logger.warn(`Sensitive tag detected: "${tag}"`);
            return true;
          }
        }
      }
    }
    
    return false;
  },

  validateInput(data, options = {}) {
    const errors = [];
    
    const checkField = (value, fieldName) => {
      if (typeof value === 'string') {
        if (this.containsSensitiveWord(value)) {
          errors.push({
            field: fieldName,
            message: `${fieldName}包含敏感内容`
          });
        }
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
          checkField(item, `${fieldName}[${index}]`);
        });
      } else if (typeof value === 'object' && value !== null) {
        for (const [key, val] of Object.entries(value)) {
          checkField(val, `${fieldName}.${key}`);
        }
      }
    };
    
    if (data.tags && Array.isArray(data.tags)) {
      if (this.containsSensitiveTag(data.tags)) {
        errors.push({
          field: 'tags',
          message: '标签包含敏感内容'
        });
      }
    }
    
    for (const [field, value] of Object.entries(data)) {
      if (['name', 'description', 'origin', 'artist', 'material'].includes(field)) {
        if (typeof value === 'string' && this.containsSensitiveWord(value)) {
          errors.push({
            field,
            message: `${field}包含敏感内容`
          });
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  },

  maskSensitiveContent(str) {
    if (typeof str !== 'string') return str;
    
    let result = str;
    const lowerResult = result.toLowerCase();
    
    for (const word of SENSITIVE_WORDS) {
      const regex = new RegExp(word, 'gi');
      result = result.replace(regex, '***');
    }
    
    for (const tag of SENSITIVE_TAGS) {
      const regex = new RegExp(tag, 'gi');
      result = result.replace(regex, '***');
    }
    
    return result;
  }
};

module.exports = security;
