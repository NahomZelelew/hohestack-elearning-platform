import { pool } from '../config/db.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { ApiError } from '../utils/ApiError.js';

// Verifies the Bearer access token and attaches req.user = { id, role }.
export async function authenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(ApiError.unauthorized());

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    return next(ApiError.unauthorized(message));
  }

  try {
    const userId = Number(payload.sub);
    const [[user]] = await pool.query(
      `SELECT u.status, u.audience_track, r.name AS role
        FROM users u
        JOIN roles r ON r.id = u.role_id
        WHERE u.id = ? LIMIT 1`,
      [userId],
    );
    if (!user || user.status !== 'active') {
      return next(ApiError.forbidden('Account is suspended or inactive'));
    }

    req.user = { id: userId, role: String(user.role || '').toLowerCase(), audience_track: user.audience_track };
    return next();
  } catch (err) {
    return next(err);
  }
}

// Attaches req.user when a valid Bearer token is present, otherwise continues as guest.
export async function optionalAuthenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next();
  try {
    const payload = verifyAccessToken(token);
    const userId = Number(payload.sub);
    const [[user]] = await pool.query(
      `SELECT u.status, u.audience_track, r.name AS role
        FROM users u
        JOIN roles r ON r.id = u.role_id
        WHERE u.id = ? LIMIT 1`,
      [userId],
    );
    if (user && user.status === 'active') {
      req.user = { id: userId, role: String(user.role || '').toLowerCase(), audience_track: user.audience_track };
    }
  } catch {
    // Ignore invalid/expired token for guest-capable routes
  }
  return next();
}