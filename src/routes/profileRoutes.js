import express from 'express';
import {
  getMyProfile,
  saveMyProfile,
  getPublicProfile,
} from '../controllers/profileController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { writeLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { profileSchema } from '../lib/schemas.js';

const router = express.Router();

router.get('/me', requireAuth, getMyProfile);
router.put(
  '/me',
  requireAuth,
  writeLimiter,
  validateBody(profileSchema),
  saveMyProfile,
);
router.get('/:userId', validateIdParams('userId'), getPublicProfile);

export default router;
