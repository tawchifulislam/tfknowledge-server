import express from 'express';
import { startRead, completeRead } from '../controllers/readController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { readLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { readStartSchema, readCompleteSchema } from '../lib/schemas.js';

const router = express.Router();

router.post('/start', requireAuth, readLimiter, validateBody(readStartSchema), startRead);
router.post(
  '/complete',
  requireAuth,
  readLimiter,
  validateBody(readCompleteSchema),
  completeRead,
);

export default router;
