import express from 'express';
import {
  getCriteria,
  listMyResearch,
  getMyResearch,
  createResearch,
  updateResearch,
  submitResearch,
  withdrawResearch,
  deleteResearch,
  listPending,
  getForReview,
  approveResearch,
  requestChanges,
} from '../controllers/researchController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { writeLimiter, authActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateIdParams } from '../middleware/validate.js';
import { researchDraftSchema, reviewNoteSchema } from '../lib/schemas.js';

const router = express.Router();

// once someone is an admin, their new writing goes through the editor
const readersOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return next();
  res.status(403).json({ message: 'Admins publish from the editor, as Editor.' });
};

router.get('/criteria', getCriteria);

// reader
router.get('/mine', requireAuth, listMyResearch);
router.get('/mine/:id', requireAuth, validateIdParams('id'), getMyResearch);
router.post(
  '/',
  requireAuth,
  readersOnly,
  writeLimiter,
  validateBody(researchDraftSchema),
  createResearch,
);
router.put(
  '/:id',
  requireAuth,
  writeLimiter,
  validateIdParams('id'),
  validateBody(researchDraftSchema),
  updateResearch,
);
router.post(
  '/:id/submit',
  requireAuth,
  readersOnly,
  authActionLimiter,
  validateIdParams('id'),
  submitResearch,
);
router.post(
  '/:id/withdraw',
  requireAuth,
  authActionLimiter,
  validateIdParams('id'),
  withdrawResearch,
);
router.delete('/:id', requireAuth, validateIdParams('id'), deleteResearch);

// admin review
router.get('/admin/pending', requireAdmin, listPending);
router.get('/admin/:id', requireAdmin, validateIdParams('id'), getForReview);
router.post(
  '/admin/:id/approve',
  requireAdmin,
  validateIdParams('id'),
  approveResearch,
);
router.post(
  '/admin/:id/request-changes',
  requireAdmin,
  validateIdParams('id'),
  validateBody(reviewNoteSchema),
  requestChanges,
);

export default router;
