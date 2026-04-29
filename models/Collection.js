const { v4: uuidv4 } = require('uuid');
const FileStorage = require('../utils/file-storage');
const config = require('../config');
const logger = require('../utils/logger');

const storage = new FileStorage(config.data.collectionsPath);

class Collection {
  constructor(data) {
    this.id = data.id || uuidv4();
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

  static findAll(options = {}) {
    logger.info('Finding all collections');
    let collections = storage.read().map(c => new Collection(c));

    if (options.yearStart !== undefined && options.yearStart !== null) {
      collections = collections.filter(c => c.collectionYear >= options.yearStart);
    }
    if (options.yearEnd !== undefined && options.yearEnd !== null) {
      collections = collections.filter(c => c.collectionYear <= options.yearEnd);
    }
    if (options.material) {
      collections = collections.filter(c => 
        c.material.toLowerCase().includes(options.material.toLowerCase())
      );
    }
    if (options.keyword) {
      const keyword = options.keyword.toLowerCase();
      collections = collections.filter(c =>
        c.name.toLowerCase().includes(keyword) ||
        c.description.toLowerCase().includes(keyword) ||
        (c.artist && c.artist.toLowerCase().includes(keyword))
      );
    }

    if (options.sortBy) {
      const sortOrder = options.sortOrder === 'desc' ? -1 : 1;
      collections.sort((a, b) => {
        if (a[options.sortBy] < b[options.sortBy]) return -1 * sortOrder;
        if (a[options.sortBy] > b[options.sortBy]) return 1 * sortOrder;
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

  static create(data) {
    logger.info(`Creating new collection: ${data.name}`);
    const collection = new Collection(data);
    const collections = storage.read();
    collections.push(collection);
    storage.write(collections);
    return collection;
  }

  static update(id, data) {
    logger.info(`Updating collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }

    const updatedCollection = new Collection({
      ...collections[index],
      ...data,
      id: collections[index].id,
      createdAt: collections[index].createdAt,
      updatedAt: new Date().toISOString()
    });

    collections[index] = updatedCollection;
    storage.write(collections);
    return updatedCollection;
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
    return true;
  }

  static archive(id) {
    logger.info(`Archiving collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }

    collections[index].archived = true;
    collections[index].archivedAt = new Date().toISOString();
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    return new Collection(collections[index]);
  }

  static addImage(id, imagePath) {
    logger.info(`Adding image to collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }

    if (!collections[index].images) {
      collections[index].images = [];
    }
    
    collections[index].images.push(imagePath);
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    return new Collection(collections[index]);
  }

  static removeImage(id, imagePath) {
    logger.info(`Removing image from collection: ${id}`);
    const collections = storage.read();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      return null;
    }

    if (collections[index].images) {
      collections[index].images = collections[index].images.filter(img => img !== imagePath);
    }
    
    collections[index].updatedAt = new Date().toISOString();
    
    storage.write(collections);
    return new Collection(collections[index]);
  }

  static getStats() {
    logger.info('Getting collection statistics');
    const collections = storage.read();
    
    const materials = {};
    const years = [];
    
    collections.forEach(c => {
      materials[c.material] = (materials[c.material] || 0) + 1;
      if (c.collectionYear) {
        years.push(c.collectionYear);
      }
    });

    return {
      total: collections.length,
      archived: collections.filter(c => c.archived).length,
      byMaterial: materials,
      yearRange: years.length > 0 ? {
        min: Math.min(...years),
        max: Math.max(...years)
      } : null
    };
  }

  toJSON() {
    return {
      id: this.id,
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
