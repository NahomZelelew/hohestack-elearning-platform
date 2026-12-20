import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize, ROLES } from '../../middleware/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as controller from './certificates.controller.js';

const router = Router();

const verifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/me/dashboard', authenticate, authorize(ROLES.STUDENT), asyncHandler(controller.getDashboard));
router.get('/me/certificates', authenticate, asyncHandler(controller.listMyCertificates));
router.get('/me/certificates/:certificateCode/pdf', authenticate, asyncHandler(controller.downloadCertificatePdf));
router.get('/certificates/verify/:certificateCode', verifyLimiter, asyncHandler(controller.verifyPublicCertificate));

export default router;
