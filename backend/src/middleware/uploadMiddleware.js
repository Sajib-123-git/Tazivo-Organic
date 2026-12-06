const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const PRODUCT_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/products');
fs.mkdirSync(PRODUCT_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, PRODUCT_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `prod-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
  },
});

const uploadProductImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Only JPEG, PNG, and WebP product images are allowed', 400));
    }
    return cb(null, true);
  },
});

module.exports = {
  uploadProductImage,
  PRODUCT_UPLOAD_DIR,
};
