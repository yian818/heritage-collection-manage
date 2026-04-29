const { v4: uuidv4 } = require('uuid');
const FileStorage = require('../utils/file-storage');
const config = require('../config');
const logger = require('../utils/logger');
const { ErrorCode, createError } = require('../utils/error-codes');

const storage = new FileStorage(config.data.collectionsPath);

class Collection {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.uniqueCode = data.uniqueCode || this._generateUniqueCode(data);
    this.name = data.name;
    this.description = data.description || '';
    this.material = data.material;
    this.collectionYear = data.collectionYear;
    this.origin = data.origin || '';
    this.artist = data.artist || '';
    this.tags = data.tags || [];
    this.images = data.images || [];
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    this.archived = data.archived || false;
    this.archivedAt = data.archivedAt || null;
  }

  _generateUniqueCode(data) {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 6);
    return `HC-${timestamp}-${random}`.toUpperCase();
  }

  _generateSignature(data) {
    const name = (data.name || '').trim().toLowerCase();
    const material = (data.material || '').trim().toLowerCase();
    const year = data.collectionYear || 0;
    const origin = (data.origin || '').trim().toLowerCase();
    const artist = (data.artist || '').trim().toLowerCase();
    
    return `${name}|${material}|${year}|${origin}|${artist}`;
  }

  _isDuplicate(existing, newData, excludeId = null) {
    if (existing.id === excludeId) {
      return false;
    }
    
    if (newData.uniqueCode && existing.uniqueCode === newData.uniqueCode) {
      return { isDuplicate: true, type: 'uniqueCode', field: 'uniqueCode' };
    }
    
    const existingSig = this._generateSignature(existing);
    const newSig = this._generateSignature(newData);
    
    if (existingSig === newSig) {
      return { isDuplicate: true, type: 'signature', field: 'combination' };
    }
    
    return { isDuplicate: false };
  }

  _checkDuplicates(collections, data, excludeId = null) {
    const duplicates = [];
    
    for (const existing of collections) {
      const result = this._isDuplicate(existing, data, excludeId);
      if (result.isDuplicate) {
        duplicates.push({
          existingId: existing.id,
          existingName: existing.name,
          type: result.type,
          field: result.field
        });
      }
    }
    
    return duplicates;
  }

  static findAll(options = {}) {
    logger.info('Finding all collections');
    let collections = storage.read().map(c => new Collection(c));

    if (options.yearStart !== undefined && options.yearStart !== null) {
      collections = collections.filter(c => {
        if (c.collectionYear === undefined || c.collectionYear === null) return false;
        return c.collectionYear >= options.yearStart;
      });
    }
    if (options.yearEnd !== undefined && options.yearEnd !== null) {
      collections = collections.filter(c => {
        if (c.collectionYear === undefined || c.collectionYear === null) return false;
        return c.collectionYear <= options.yearEnd;
      });
    }
    if (options.material) {
      collections = collections.filter(c => 
        c.material && c.material.toLowerCase().includes(options.material.toLowerCase())
      );
    }
    if (options.keyword) {
      const keyword = options.keyword.toLowerCase();
      collections = collections.filter(c =>
        (c.name && c.name.toLowerCase().includes(keyword)) ||
        (c.description && c.description.toLowerCase().includes(keyword)) ||
        (c.artist && c.artist.toLowerCase().includes(keyword))
      );
    }

    if (options.archived !== undefined && options.archived !== null) {
      collections = collections.filter(c => c.archived === options.archived);
    }

    if (options.sortBy) {
      const sortOrder = options.sortOrder === 'desc' ? -1 : 1;
      collections.sort((a, b) => {
        const aVal = a[options.sortBy];
        const bVal = b[options.sortBy];
        
        if (aVal === undefined || aVal === null) return 1 * sortOrder;
        if (bVal === undefined || bVal === null) return -1 * sortOrder;
        
        if (aVal < bVal) return -1 * sortOrder;
        if (aVal > bVal) return 1 * sortOrder;
        return 0;
      });
    } else {
      collections.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const total = collections.length;
    
    if (options.page !== undefined && options.pageSize !== undefined) {
      const startIndex = (options.page - 1) * options.pageSize;
      const endIndex = startIndex + options.pageSize;
      collections = collections.slice(startIndex, endIndex);
    }

    return {
      list: collections,
      pagination: {
        page: options.page || 1,
        pageSize: options.pageSize || total,
        total,
        totalPages: Math.ceil(total / (options.pageSize || total))
      }
    };
  }

  static findById(id) {
    logger.info(`Finding collection by id: ${id}`);
    const collections = storage.read();
    const collection = collections.find(c => c.id === id);
    return collection ? new Collection(collection) : null;
  }

  static findByUniqueCode(uniqueCode) {
    logger.info(`Finding collection by uniqueCode: ${uniqueCode}`);
    const collections = storage.read();
    const collection = collections.find(c => c.uniqueCode === uniqueCode);
    return collection ? new Collection(collection) : null;
  }

  static create(data) {
    logger.info(`Creating new collection: ${data.name}`);
    
    const collections = storage.read();
    
    const instance = new Collection({});
    const duplicates = instance._checkDuplicates(collections, data);
    
    if (duplicates.length > 0) {
      const duplicateInfo = duplicates[0];
      logger.warn(`Duplicate collection detected: ${JSON.stringify(duplicateInfo)}`);
      
      if (duplicateInfo.type === 'uniqueCode') {
        throw createError(ErrorCode.COLLECTION_UNIQUE_CODE_DUPLICATE, 
          `藏品唯一编号已存在: ${data.uniqueCode}`);
      } else {
        throw createError(ErrorCode.COLLECTION_DUPLICATE, 
          `藏品信息已存在，请勿重复录入。相似藏品: ${duplicateInfo.existingName}`);
      }
    }
    
    const collection = new Collection(data);
    collections.push(collection);
    storage.write(collections);
    
    logger.info(`Collection created with uniqueCode: ${collection.uniqueCode}`);
    return collection;
  }

  static async createSafe(data) {
    return storage.transaction(async (collections) => {
      const instance = new Collection({});
      const duplicates = instance._checkDuplicates(collections, data);
      
      if (duplicates.length > 0) {
        const duplicateInfo = duplicates[0];
        logger.warn(`Duplicate collection detected in transaction: ${JSON.stringify(duplicateInfo)}`);
        
        if (duplicateInfo.type === 'uniqueCode') {
          throw createError(ErrorCode.COLLECTION_UNIQUE_CODE_DUPLICATE, 
            `藏品唯一编号已存在: ${data.uniqueCode}`);
        } else {
          throw createError(ErrorCode.COLLECTION_DUPLICATE, 
            `藏品信息已存在，请勿重复录入。相似藏品: ${duplicateInfo.existingName}`);
        }
      }
      
      const collection = new Collection(data);
      collections.push(collection);
      
      logger.info(`Collection created in transaction with uniqueCode: ${collection.uniqueCode}`);
      return collection;
    });
  }

  static update(id, data) {
    logger.info(`Updating collection: ${id}`);
    
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }
    
    const existing = collections[index];
    
    if (existing.archived) {
      logger.warn(`Cannot update archived collection: ${id}`);
      throw createError(ErrorCode.COLLECTION_ARCHIVED_CANNOT_MODIFY, 
        '已归档的藏品无法修改，请先取消归档');
    }
    
    const updateData = { ...existing, ...data };
    
    const instance = new Collection({});
    const duplicates = instance._checkDuplicates(collections, updateData, id);
    
    if (duplicates.length > 0) {
      const duplicateInfo = duplicates[0];
      logger.warn(`Duplicate detected during update: ${JSON.stringify(duplicateInfo)}`);
      
      if (duplicateInfo.type === 'uniqueCode') {
        throw createError(ErrorCode.COLLECTION_UNIQUE_CODE_DUPLICATE, 
          `藏品唯一编号已存在: ${data.uniqueCode}`);
      } else {
        throw createError(ErrorCode.COLLECTION_DUPLICATE, 
          `藏品信息已存在，请勿重复录入。相似藏品: ${duplicateInfo.existingName}`);
      }
    }
    
    const updatedCollection = new Collection({
      ...existing,
      ...data,
      id: existing.id,
      uniqueCode: existing.uniqueCode,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
      archived: existing.archived,
      archivedAt: existing.archivedAt
    });

    collections[index] = updatedCollection;
    storage.write(collections);
    
    logger.info(`Collection updated: ${id}`);
    return updatedCollection;
  }

  static async updateSafe(id, data) {
    return storage.transaction(async (collections) => {
      const index = collections.findIndex(c => c.id === id);
      
      if (index === -1) {
        return null;
      }
      
      const existing = collections[index];
      
      if (existing.archived) {
        logger.warn(`Cannot update archived collection in transaction: ${id}`);
        throw createError(ErrorCode.COLLECTION_ARCHIVED_CANNOT_MODIFY, 
          '已归档的藏品无法修改，请先取消归档');
      }
      
      const updateData = { ...existing, ...data };
      
      const instance = new Collection({});
      const duplicates = instance._checkDuplicates(collections, updateData, id);
      
      if (duplicates.length > 0) {
        const duplicateInfo = duplicates[0];
        logger.warn(`Duplicate detected during update in transaction: ${JSON.stringify(duplicateInfo)}`);
        
        if (duplicateInfo.type === 'uniqueCode') {
          throw createError(ErrorCode.COLLECTION_UNIQUE_CODE_DUPLICATE, 
            `藏品唯一编号已存在: ${data.uniqueCode}`);
        } else {
          throw createError(ErrorCode.COLLECTION_DUPLICATE, 
            `藏品信息已存在，请勿重复录入。相似藏品: ${duplicateInfo.existingName}`);
        }
      }
      
      const updatedCollection = new Collection({
        ...existing,
        ...data,
        id: existing.id,
        uniqueCode: existing.uniqueCode,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
        archived: existing.archived,
        archivedAt: existing.archivedAt
      });

      collections[index] = updatedCollection;
      
      logger.info(`Collection updated in transaction: ${id}`);
      return updatedCollection;
    });
  }

  static delete(id) {
    logger.info(`Deleting collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return false;
    }

    collections.splice(index, 1);
    storage.write(collections);
    
    logger.info(`Collection deleted: ${id}`);
    return true;
  }

  static archive(id) {
    logger.info(`Archiving collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }
    
    if (collections[index].archived) {
      logger.warn(`Collection already archived: ${id}`);
      throw createError(ErrorCode.COLLECTION_ALREADY_ARCHIVED, '藏品已经归档');
    }

    collections[index].archived = true;
    collections[index].archivedAt = new Date().toISOString();
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    logger.info(`Collection archived: ${id}`);
    return new Collection(collections[index]);
  }

  static unarchive(id) {
    logger.info(`Unarchiving collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }
    
    if (!collections[index].archived) {
      logger.warn(`Collection not archived: ${id}`);
      return new Collection(collections[index]);
    }

    collections[index].archived = false;
    collections[index].archivedAt = null;
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    logger.info(`Collection unarchived: ${id}`);
    return new Collection(collections[index]);
  }

  static addImage(id, imagePath) {
    logger.info(`Adding image to collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }
    
    if (collections[index].archived) {
      logger.warn(`Cannot add image to archived collection: ${id}`);
      throw createError(ErrorCode.COLLECTION_ARCHIVED_CANNOT_MODIFY, 
        '已归档的藏品无法添加图片，请先取消归档');
    }

    if (!collections[index].images) {
      collections[index].images = [];
    }
    
    collections[index].images.push(imagePath);
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    logger.info(`Image added to collection: ${id}`);
    return new Collection(collections[index]);
  }

  static removeImage(id, imagePath) {
    logger.info(`Removing image from collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }
    
    if (collections[index].archived) {
      logger.warn(`Cannot remove image from archived collection: ${id}`);
      throw createError(ErrorCode.COLLECTION_ARCHIVED_CANNOT_MODIFY, 
        '已归档的藏品无法删除图片，请先取消归档');
    }

    if (collections[index].images) {
      collections[index].images = collections[index].images.filter(img => img !== imagePath);
    }
    
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    logger.info(`Image removed from collection: ${id}`);
    return new Collection(collections[index]);
  }

  static getStats() {
    logger.info('Getting collection statistics');
    const collections = storage.read();
    
    const materials = {};
    const years = [];
    const archivedCount = collections.filter(c => c.archived).length;
    
    collections.forEach(c => {
      materials[c.material] = (materials[c.material] || 0) + 1;
      if (c.collectionYear) {
        years.push(c.collectionYear);
      }
    });

    return {
      total: collections.length,
      archived: archivedCount,
      active: collections.length - archivedCount,
      byMaterial: materials,
      yearRange: years.length > 0 ? {
        min: Math.min(...years),
        max: Math.max(...years)
      } : null,
      uniqueCodes: collections.map(c => c.uniqueCode).filter(Boolean)
    };
  }

  static getDuplicates() {
    logger.info('Checking for duplicate collections');
    const collections = storage.read();
    const duplicates = [];
    const instance = new Collection({});
    
    for (let i = 0; i < collections.length; i++) {
      for (let j = i + 1; j < collections.length; j++) {
        const result = instance._isDuplicate(collections[i], collections[j]);
        if (result.isDuplicate) {
          duplicates.push({
            type: result.type,
            field: result.field,
            item1: {
              id: collections[i].id,
              uniqueCode: collections[i].uniqueCode,
              name: collections[i].name
            },
            item2: {
              id: collections[j].id,
              uniqueCode: collections[j].uniqueCode,
              name: collections[j].name
            }
          });
        }
      }
    }
    
    return {
      total: collections.length,
      duplicatePairs: duplicates.length,
      duplicates
    };
  }

  static getStorageStats() {
    return storage.getStats();
  }

  static repairData() {
    return storage.repair();
  }

  toJSON() {
    return {
      id: this.id,
      uniqueCode: this.uniqueCode,
      name: this.name,
      description: this.description,
      material: this.material,
      collectionYear: this.collectionYear,
      origin: this.origin,
      artist: this.artist,
      tags: this.tags,
      images: this.images,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      archived: this.archived,
      archivedAt: this.archivedAt
    };
  }
}

module.exports = Collection;
