import { Router } from 'express';
import { getPublicCode } from '../controllers/publicController.js';
import { publicRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/:publicId', publicRateLimiter, getPublicCode);

export default router;
