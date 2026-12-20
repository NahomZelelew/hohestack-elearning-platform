import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { serializeUser } from '../../utils/serializeUser.js';
import { setRefreshCookie } from '../auth/auth.controller.js';
import { findUserById } from '../auth/auth.service.js';
import * as users from './users.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) throw ApiError.unauthorized();
  res.json({ user: serializeUser(user) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await users.updateProfile(req.user.id, req.body);
  res.json({ user: serializeUser(user) });
});

export const changeMyPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const session = await users.changePassword(req.user.id, currentPassword, newPassword, req.get('user-agent'));
  setRefreshCookie(res, session.refreshToken);
  res.json({ accessToken: session.accessToken, user: session.user, message: 'Password changed' });
});

export const requestPinCode = asyncHandler(async (req, res) => {
  const result = await users.requestParentPinEmailCode(req.user.id);
  res.json(result);
});

export const verifyPin = asyncHandler(async (req, res) => {
  await users.verifyParentPin(req.user.id, req.body.pin);
  res.json({ success: true });
});