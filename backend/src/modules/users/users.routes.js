import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/authenticate.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './users.controller.js';
import { changePasswordSchema, updateProfileSchema, verifyPinSchema } from './users.schemas.js';

const pinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `pin:${req.user.id}`,
});

const emailCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => `pin-email:${req.user.id}`,
});

const onlyWithPinOrCode = (limiter) => (req, res, next) =>
  req.body?.parentPin === undefined && req.body?.emailCode === undefined ? next() : limiter(req, res, next);

const router = Router();
router.use(authenticate);

router.get('/', controller.getMe);
router.patch(
  '/',
  onlyWithPinOrCode(authLimiter),
  onlyWithPinOrCode(pinLimiter),
  validate(updateProfileSchema),
  controller.updateMe,
);
router.patch('/password', authLimiter, validate(changePasswordSchema), controller.changeMyPassword);
router.post('/parent-controls/request-pin-code', authLimiter, emailCodeLimiter, controller.requestPinCode);
router.post('/parent-controls/verify-pin', authLimiter, pinLimiter, validate(verifyPinSchema), controller.verifyPin);

export default router;