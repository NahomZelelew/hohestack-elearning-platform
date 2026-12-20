import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuthenticate } from '../../middleware/authenticate.js';
import { askTutor } from './ai.controller.js';

const router = Router();

const tutorLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: (req) => (req.user ? 25 : 8),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user?.id || req.ip),
  message: { message: 'Too many tutor messages. Take a short break and try again in a few minutes.' },
});

router.post('/tutor', optionalAuthenticate, tutorLimiter, askTutor);

export default router;

