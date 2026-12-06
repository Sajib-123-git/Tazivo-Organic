const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();
const authLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 100 });

const baseUserRules = [
  { field: 'fullName', required: true, type: 'string', minLength: 2 },
  { field: 'email', required: true, type: 'email' },
  { field: 'password', required: true, type: 'string', minLength: 6 },
  { field: 'phone', required: false, type: 'string', minLength: 6 },
];

router.post(
  '/register/customer',
  validateRequest(baseUserRules),
  authController.registerCustomer
);

router.post(
  '/register/farmer',
  validateRequest([
    ...baseUserRules,
    { field: 'farmName', required: true, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: true, type: 'string', minLength: 2 },
  ]),
  authController.registerFarmer
);

router.post(
  '/register',
  validateRequest([
    ...baseUserRules,
    { field: 'role', required: false, enum: ['CUSTOMER', 'FARMER', 'ADMIN'] },
  ]),
  authController.register
);

router.post(
  '/login',
  authLimiter,
  validateRequest([
    { field: 'email', required: true, type: 'email' },
    { field: 'password', required: true, type: 'string', minLength: 1 },
  ]),
  authController.login
);

router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);

router.patch(
  '/me',
  authenticate,
  validateRequest([
    { field: 'fullName', required: false, type: 'string', minLength: 2 },
    { field: 'phone', required: false, type: 'string', minLength: 6 },
    { field: 'farmName', required: false, type: 'string', minLength: 2 },
    { field: 'farmLocation', required: false, type: 'string', minLength: 2 },
  ]),
  authController.updateMe
);

router.patch(
  '/change-password',
  authenticate,
  validateRequest([
    { field: 'currentPassword', required: true, type: 'string', minLength: 1 },
    { field: 'newPassword', required: true, type: 'string', minLength: 6 },
  ]),
  authController.changePassword
);

module.exports = router;
