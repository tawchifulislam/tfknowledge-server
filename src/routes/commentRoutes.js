import express from 'express';
import {
  createComment,
  getPostComments,
  updateComment,
  deleteComment,
} from '../controllers/commentController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { commentLimiter, authActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { createCommentSchema, updateCommentSchema } from '../lib/schemas.js';

import { ownCommentOnly } from '../middleware/adminLevel.js';

const router = express.Router();

router.get('/:postId', validateIdParams('postId'), getPostComments);
router.post(
  '/',
  requireAuth,
  commentLimiter,
  validateBody(createCommentSchema),
  createComment,
);
router.put(
  '/:id',
  requireAuth,
  authActionLimiter,
  validateIdParams('id'),
  validateBody(updateCommentSchema),
  updateComment,
);
router.delete('/:id', requireAuth, validateIdParams('id'), ownCommentOnly, deleteComment);

export default router;
