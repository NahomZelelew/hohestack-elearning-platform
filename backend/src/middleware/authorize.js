import { ApiError } from '../utils/ApiError.js';

export const ROLES = Object.freeze({ STUDENT: 'student', INSTRUCTOR: 'instructor', ADMIN: 'admin' });

// Usage: router.get('/x', authenticate, authorize('admin', 'instructor'), handler)
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!allowedRoles.includes(req.user.role)) return next(ApiError.forbidden());
  return next();
};
