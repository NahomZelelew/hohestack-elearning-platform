import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  updateUserSchema,
  updateCourseSchema,
  revokeCertificateSchema,
  createReportSchema,
  resolveReportSchema,
} from './admin.schemas.js';
import * as controller from './admin.controller.js';

// Public-facing reporting (any authenticated user)

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  // Runs after authenticate, so limit per user rather than per IP.
  keyGenerator: (req) => `report:${req.user.id}`,
  message: {
    success: false,
    message: 'Too many reports submitted. Please try again in a few minutes.',
  },
});

export const reportsRouter = Router();

reportsRouter.post(
  '/',
  authenticate,
  reportLimiter,
  validate(createReportSchema),
  controller.createReport
);

// Admin 

const adminRouter = Router();

adminRouter.use(authenticate, authorize('admin'));

adminRouter.get('/stats', controller.getStats);

adminRouter.get('/users', controller.listUsers);
adminRouter.patch('/users/:userId', validate(updateUserSchema), controller.updateUser);

adminRouter.get('/courses', controller.listCourses);
adminRouter.patch('/courses/:courseId', validate(updateCourseSchema), controller.updateCourse);

adminRouter.get('/certificates', controller.listCertificates);
adminRouter.patch(
  '/certificates/:code/revoke',
  validate(revokeCertificateSchema),
  controller.revokeCertificate
);

adminRouter.get('/reports', controller.listReports);
adminRouter.patch('/reports/:reportId', validate(resolveReportSchema), controller.resolveReport);

export default adminRouter;
