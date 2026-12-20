import rateLimit from 'express-rate-limit';
import { isProd } from '../config/env.js';

// Brute-force protection for credential endpoints.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 20 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts. Please try again later.' } },
});
