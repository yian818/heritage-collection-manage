const express = require('express');
const collectionController = require('../controllers/collectionController');
const validate = require('../middleware/validation');
const uploadMiddleware = require('../middleware/upload');

const router = express.Router();

router.get('/stats', collectionController.getCollectionStats);

router.get('/',
  validate('queryParams', 'query'),
  collectionController.getAllCollections
);

router.get('/:id', collectionController.getCollectionById);

router.post('/',
  validate('collectionCreate', 'body'),
  collectionController.createCollection
);

router.put('/:id',
  validate('collectionUpdate', 'body'),
  collectionController.updateCollection
);

router.delete('/:id', collectionController.deleteCollection);

router.post('/:id/archive', collectionController.archiveCollection);

router.post('/:id/images',
  uploadMiddleware('image'),
  collectionController.uploadImage
);

router.delete('/:id/images/:imagePath(*)', collectionController.removeImage);

module.exports = router;
