import { Router } from 'express';
import {
  handleBookingSubmit,
  getBookingsList,
  updateBookingStatusHandler,
  deleteBookingHandler,
  bookingSchema,
} from '../controllers/booking.controller';
import { validateBody } from '../middlewares/validate';
import { requireAdmin } from '../security/adminAuth';
import { createRateLimiter } from '../middlewares/rateLimit';

const router = Router();
const bookingLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

// POST /api/bookings - Request a discovery call
router.post('/', bookingLimiter, validateBody(bookingSchema), handleBookingSubmit);

// GET /api/bookings - Retrieve booking requests
router.get('/', requireAdmin, getBookingsList);

// PATCH /api/bookings/:id - Update booking status
router.patch('/:id', requireAdmin, updateBookingStatusHandler);

// DELETE /api/bookings/:id - Delete booking
router.delete('/:id', requireAdmin, deleteBookingHandler);

export default router;
