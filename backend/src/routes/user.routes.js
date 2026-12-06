const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles, authorizeSelfOrAdmin } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles('ADMIN'), userController.listUsers);

router.get('/:id', validatePositiveIntParam('id'), authorizeSelfOrAdmin('id'), userController.getUserById);

router.post(
  '/',
  authorizeRoles('ADMIN'),
  validateRequest([
    { field: 'fullName', required: true, type: 'string', minLength: 2 },
    { field: 'email', required: true, type: 'email' },
    { field: 'password', required: true, type: 'string', minLength: 6 },
    { field: 'role', required: false, enum: ['CUSTOMER', 'FARMER'] },
  ]),
  userController.createUser
);

router.patch(
  '/:id',
  validatePositiveIntParam('id'),
  authorizeSelfOrAdmin('id'),
  validateRequest([
    { field: 'fullName', required: false, type: 'string', minLength: 2 },
    { field: 'phone', required: false, type: 'string', minLength: 6 },
  ]),
  userController.updateUserProfile
);

router.get(
  '/:id/addresses',
  validatePositiveIntParam('id'),
  authorizeSelfOrAdmin('id'),
  userController.listUserAddresses
);

router.post(
  '/:id/addresses',
  validatePositiveIntParam('id'),
  authorizeSelfOrAdmin('id'),
  validateRequest([
    { field: 'recipientName', required: true, type: 'string', minLength: 2 },
    { field: 'phone', required: true, type: 'string', minLength: 6 },
    { field: 'streetLine', required: true, type: 'string', minLength: 4 },
    { field: 'city', required: true, type: 'string', minLength: 2 },
    { field: 'postalCode', required: true, type: 'string', minLength: 3 },
  ]),
  userController.addUserAddress
);

module.exports = router;
