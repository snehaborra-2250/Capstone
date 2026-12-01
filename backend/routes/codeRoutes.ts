import { Router } from 'express';
import multer from 'multer';
import {
  createCode,
  deleteCode,
  getCodeById,
  getCodes,
  getDashboardStats,
  serveLocalMedia,
  uploadImage,
} from '../controllers/codeController.js';
import { requireAuth } from '../middleware/auth.js';
import { apiRateLimiter } from '../middleware/rateLimit.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error('Only PNG, JPG, and WEBP images are allowed.'), { status: 400 }));
    }
  },
});

const router = Router();

router.post('/codes', apiRateLimiter, requireAuth, createCode);
router.get('/codes', apiRateLimiter, requireAuth, getCodes);
router.get('/codes/:id', apiRateLimiter, requireAuth, getCodeById);
router.delete('/codes/:id', apiRateLimiter, requireAuth, deleteCode);

router.get('/dashboard/stats', apiRateLimiter, requireAuth, getDashboardStats);
router.post('/upload', apiRateLimiter, requireAuth, upload.single('image'), uploadImage);
router.get('/media/:filename', serveLocalMedia);

export default router;
