import express from 'express';
import {
  createTopicRequest,
  getAllTopicRequests,
  getMyTopicRequests,
  updateTopicStatus,
  deleteTopicRequest,
} from '../controllers/topicRequestController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { authActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { topicRequestSchema, topicStatusSchema } from '../lib/schemas.js';

import { claimTopic, releaseTopic } from '../controllers/claimController.js';

import { saveTopicLink } from '../controllers/topicLinkController.js';

import { ownTopicOnly } from '../middleware/adminLevel.js';

const router = express.Router();

router.get('/', optionalAuth, getAllTopicRequests);
router.get('/mine', requireAuth, getMyTopicRequests);
router.post(
  '/',
  requireAuth,
  authActionLimiter,
  validateBody(topicRequestSchema),
  createTopicRequest,
);
router.patch(
  '/:id/status',
  requireAdmin,
  validateIdParams('id'),
  validateBody(topicStatusSchema),
  updateTopicStatus,
);
router.post('/:id/claim', requireAuth, authActionLimiter, validateIdParams('id'), claimTopic);
router.delete('/:id/claim', requireAuth, validateIdParams('id'), releaseTopic);
router.patch('/:id/link', requireAuth, authActionLimiter, validateIdParams('id'), saveTopicLink);
router.delete('/:id', requireAuth, validateIdParams('id'), ownTopicOnly, deleteTopicRequest);

export default router;
