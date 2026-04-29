const { v4: uuidv4 } = require('uuid');
const FileStorage = require('../utils/file-storage');
const config = require('../config');
const logger = require('../utils/logger');

const storage = new FileStorage(config.data.materialsPath);

class Material {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.name = data.name;
    this.description = data.description || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  static findAll() {
    logger.info('Finding all materials');
    return storage.read().map(m => new Material(m));
  }

  static findById(id) {
    logger.info(`Finding material by id: ${id}`);
    const materials = storage.read();
    const material = materials.find(m => m.id === id);
    return material ? new Material(material) : null;
  }

  static findByName(name) {
    logger.info(`Finding material by name: ${name}`);
    const materials = storage.read();
    const material = materials.find(m => m.name === name);
    return material ? new Material(material) : null;
  }

  static create(data) {
    logger.info(`Creating new material: ${data.name}`);
    const material = new Material(data);
    const materials = storage.read();
    materials.push(material);
    storage.write(materials);
    return material;
  }

  static update(id, data) {
    logger.info(`Updating material: ${id}`);
    const materials = storage.read();
    const index = materials.findIndex(m => m.id === id);
    
    if (index === -1) {
      return null;
    }

    const updatedMaterial = new Material({
      ...materials[index],
      ...data,
      id: materials[index].id,
      createdAt: materials[index].createdAt,
      updatedAt: new Date().toISOString()
    });

    materials[index] = updatedMaterial;
    storage.write(materials);
    return updatedMaterial;
  }

  static delete(id) {
    logger.info(`Deleting material: ${id}`);
    const materials = storage.read();
    const index = materials.findIndex(m => m.id === id);
    
    if (index === -1) {
      return false;
    }

    materials.splice(index, 1);
    storage.write(materials);
    return true;
  }

  static getUniqueMaterialNames() {
    logger.info('Getting unique material names');
    const materials = storage.read();
    return materials.map(m => m.name);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Material;
