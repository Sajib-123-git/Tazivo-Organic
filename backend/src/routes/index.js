const express = require('express');
const db = require('../config/db');
const { sendSuccess } = require('../utils/response');

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const categoryRoutes = require('./category.routes');
const farmerRoutes = require('./farmer.routes');
const productRoutes = require('./product.routes');
const inventoryRoutes = require('./inventory.routes');
const cartRoutes = require('./cart.routes');
const orderRoutes = require('./order.routes');
const paymentRoutes = require('./payment.routes');
const reviewRoutes = require('./review.routes');
const complaintRoutes = require('./complaint.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.get('/health', async (req, res) => {
  try {
    const dbHealth = await db.checkDatabaseHealth();
    sendSuccess(res, {
      message: 'Tazivo Organic API is healthy',
      data: {
        service: 'tazivo-organic-backend',
        uptimeSeconds: Math.round(process.uptime()),
        database: dbHealth,
      },
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable',
      data: {
        service: 'tazivo-organic-backend',
        uptimeSeconds: Math.round(process.uptime()),
        database: { connected: false },
      },
    });
  }
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/farmers', farmerRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/complaints', complaintRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
