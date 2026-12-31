import express from 'express';
import {
  createPost,
  getAllPosts,
  getAllPostsForAdmin,
  getPostBySlug,
  getPostById,
  getTags,
  updatePost,
  deletePost,
} from '../controllers/postController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { writeLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { createPostSchema, updatePostSchema } from '../lib/schemas.js';

import { ownPostOnly, ownDraftOnly } from '../middleware/adminLevel.js';

const router = express.Router();

router.get('/', getAllPosts);
router.get('/tags', getTags);
router.get('/admin/all', requireAdmin, getAllPostsForAdmin);
router.get('/admin/:id', requireAdmin, validateIdParams('id'), getPostById);
router.get('/:slug', getPostBySlug);
router.post(
  '/',
  requireAdmin,
  writeLimiter,
  validateBody(createPostSchema),
  createPost,
);
router.put(
  '/:id',
  requireAdmin,
  ownPostOnly,
  writeLimiter,
  validateIdParams('id'),
  validateBody(updatePostSchema),
  updatePost,
);
router.delete('/:id', requireAdmin, validateIdParams('id'), ownDraftOnly, deletePost);

export default router;
