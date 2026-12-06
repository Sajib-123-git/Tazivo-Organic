const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', categoryController.listCategories);
router.get('/:id', validatePositiveIntParam('id'), categoryController.getCategoryById);

router.post(
  '/',
  authenticate,
  authorizeRoles('ADMIN'),
  validateRequest([
    { field: 'categoryName', required: true, type: 'string', minLength: 2 },
    { field: 'slug', required: false, type: 'string', minLength: 2 },
    { field: 'description', required: false, type: 'string' },
  ]),
  categoryController.createCategory
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('ADMIN'),
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'categoryName', required: false, type: 'string', minLength: 2 },
    { field: 'slug', required: false, type: 'string', minLength: 2 },
  ]),
  categoryController.updateCategory
);

module.exports = router;
