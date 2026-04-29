const path = require('path');

const config = {
  port: process.env.PORT || 3000,
  data: {
    collectionsPath: path.join(__dirname, '..', 'data', 'collections.json'),
    materialsPath: path.join(__dirname, '..', 'data', 'materials.json')
  },
  uploads: {
    path: path.join(__dirname, '..', 'uploads'),
    maxSize: 5 * 1024 * 1024,
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  },
  logging: {
    level: 'info',
    filename: path.join(__dirname, '..', 'logs', 'app.log')
  }
};

module.exports = config;
