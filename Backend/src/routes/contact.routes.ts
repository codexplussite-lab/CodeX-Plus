import { Router } from 'express';
import {
  handleContactSubmit,
  getInquiriesList,
  updateInquiryStatusHandler,
  deleteInquiryHandler,
  contactSchema,
} from '../controllers/contact.controller';
import { validateBody } from '../middlewares/validate';
import { requireAdmin } from '../security/adminAuth';

const router = Router();

// POST /api/contact - Submit a new inquiry
router.post('/', validateBody(contactSchema), handleContactSubmit);

// GET /api/contact - Retrieve inquiries (internal/admin)
router.get('/', requireAdmin, getInquiriesList);

// PATCH /api/contact/:id - Update status
router.patch('/:id', requireAdmin, updateInquiryStatusHandler);

// DELETE /api/contact/:id - Delete inquiry
router.delete('/:id', requireAdmin, deleteInquiryHandler);

export default router;
