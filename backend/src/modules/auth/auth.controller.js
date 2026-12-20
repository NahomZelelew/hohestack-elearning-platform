import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as auth from './auth.service.js';

export const REFRESH_COOKIE = 'refresh_token';
const COOKIE_PATH = '/api/v1/auth';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAMESITE,
  path: COOKIE_PATH,
});

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions(), maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000 });
}

const sendSession = (res, status, { accessToken, refreshToken, user }) => {
  setRefreshCookie(res, refreshToken);
  res.status(status).json({ accessToken, user });
};

export const register = asyncHandler(async (req, res) => {
  const result = await auth.register(req.body);
  res.status(201).json(result);
});

export const verifyEmail = asyncHandler(async (req, res) => {
  sendSession(res, 200, await auth.verifyEmail(req.body, req.get('user-agent')));
});

export const resendVerification = asyncHandler(async (req, res) => {
  const devCode = await auth.resendVerification(req.body.email);
  res.json({
    message: 'If an unverified account exists for that email, a new verification code has been sent.',
    ...(devCode ? { devCode } : {}),
  });
});

export const login = asyncHandler(async (req, res) => {
  sendSession(res, 200, await auth.login(req.body, req.get('user-agent')));
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    sendSession(res, 200, await auth.rotateRefreshToken(req.cookies[REFRESH_COOKIE], req.get('user-agent')));
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await auth.revokeRefreshToken(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.status(204).end();
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const devResetUrl = await auth.requestPasswordReset(req.body.email);
  res.json({
    message: 'If an account exists for that email, a reset link has been sent.',
    ...(devResetUrl ? { devResetUrl } : {}), // only outside production
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body.token, req.body.password);
  res.json({ message: 'Password updated. You can now log in.' });
});