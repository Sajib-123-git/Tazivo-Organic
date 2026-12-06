const express = require('express');
const userController = require('../controllers/userController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', userController.listUsers);

router.get('/:id', validatePositiveIntParam('id'), userController.getUserById);

router.post(
  '/',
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
  validateRequest([
    { field: 'fullName', required: false, type: 'string', minLength: 2 },
    { field: 'phone', required: false, type: 'string', minLength: 6 },
  ]),
  userController.updateUserProfile
);

router.get('/:id/addresses', validatePositiveIntParam('id'), userController.listUserAddresses);

router.post(
  '/:id/addresses',
  validatePositiveIntParam('id'),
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
