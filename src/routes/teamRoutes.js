import express from 'express';
import { addSecondAdmin, listTeam, myLevel, removeSecondAdmin } from '../controllers/teamController.js';
import { requireMainAdmin } from '../middleware/adminLevel.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateIdParams } from '../middleware/validate.js';

const router = express.Router();

router.get('/me', requireAdmin, myLevel);
router.get('/', requireAdmin, requireMainAdmin, listTeam);
router.post('/', requireAdmin, requireMainAdmin, addSecondAdmin);
router.delete('/:id', requireAdmin, requireMainAdmin, validateIdParams('id'), removeSecondAdmin);

export default router;
