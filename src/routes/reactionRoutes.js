import express from 'express';
import {
  toggleReaction,
  getPostReactions,
} from '../controllers/reactionController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { authActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { reactionSchema } from '../lib/schemas.js';

const router = express.Router();

router.get(
  '/:postId',
  validateIdParams('postId'),
  optionalAuth,
  getPostReactions,
);
router.post(
  '/',
  requireAuth,
  authActionLimiter,
  validateBody(reactionSchema),
  toggleReaction,
);

export default router;
