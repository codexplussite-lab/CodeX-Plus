import { Router, Request, Response } from 'express';
import { storage } from '../db/storage';
import { requireAdmin } from '../security/adminAuth';

const router = Router();

router.get('/', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const [inquiries, bookings, subscriptions, cms] = await Promise.all([
      storage.getInquiries(),
      storage.getBookings(),
      storage.getSubscriptions(),
      storage.getCmsContent(),
    ]);

    const cmsObj = cms && typeof cms === 'object' ? (cms as Record<string, unknown>) : {};
    const servicesArr = Array.isArray(cmsObj.services) ? cmsObj.services : [];
    const projectsArr = Array.isArray(cmsObj.projects) ? cmsObj.projects : [];
    const teamArr = Array.isArray(cmsObj.team) ? cmsObj.team : [];

    res.status(200).json({
      success: true,
      data: {
        inquiriesCount: Array.isArray(inquiries) ? inquiries.length : 0,
        pendingInquiries: Array.isArray(inquiries)
          ? inquiries.filter((i) => i.status === 'new' || i.status === 'in_review').length
          : 0,
        bookingsCount: Array.isArray(bookings) ? bookings.length : 0,
        pendingBookings: Array.isArray(bookings)
          ? bookings.filter((b) => b.status === 'pending').length
          : 0,
        subscribersCount: Array.isArray(subscriptions) ? subscriptions.length : 0,
        servicesCount: servicesArr.length,
        projectsCount: projectsArr.length,
        teamCount: teamArr.length,
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve platform statistics',
    });
  }
});

export default router;
