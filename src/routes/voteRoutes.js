import express from 'express';
import { castVote, getUserVote } from '../controllers/voteController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { authActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { voteSchema } from '../lib/schemas.js';

const router = express.Router();

router.get(
  '/:topicRequestId',
  requireAuth,
  validateIdParams('topicRequestId'),
  getUserVote,
);
router.post(
  '/',
  requireAuth,
  authActionLimiter,
  validateBody(voteSchema),
  castVote,
);

export default router;
