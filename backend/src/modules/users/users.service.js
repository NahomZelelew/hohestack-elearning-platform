import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { pool } from '../../config/db.js';
import { env, isProd } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendEmail } from '../../utils/mailer.js';
import { createSession, findUserById, revokeAllUserSessions } from '../auth/auth.service.js';

const hashPinCode = (code) => crypto.createHash('sha256').update(`pin:${code}`).digest('hex');

async function consumePinEmailCode(conn, userId, emailCode) {
  if (!emailCode) return false;
  const tokenHash = hashPinCode(emailCode);
  const [rows] = await conn.execute(
    `SELECT id
      FROM password_reset_tokens
      WHERE user_id = ?
        AND token_hash = ?
        AND used_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
      FOR UPDATE`,
    [userId, tokenHash],
  );
  if (!rows[0]) return false;
  await conn.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [rows[0].id]);
  return true;
}

export async function requestParentPinEmailCode(userId) {
  const user = await findUserById(userId);
  if (!user) throw ApiError.notFound('User not found');

  const code = String(crypto.randomInt(100000, 1000000));
  const tokenHash = hashPinCode(code);

  await pool.execute(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
    [user.id, tokenHash],
  );

  await sendEmail({
    to: user.email,
    subject: 'HoheStack Parent PIN Verification Code',
    text: `Your HoheStack Parent PIN verification code is ${code}. It expires in 15 minutes.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0b0b0c;color:#f4f4f5;border-radius:12px;">
        <h2 style="color:#c6f432;margin:0 0 12px;">Parent Controls Verification</h2>
        <p style="color:#a1a1aa;font-size:14px;">Enter this 6-digit code to update or remove your Parent PIN (expires in 15 minutes):</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:6px;padding:16px;margin:16px 0;background:#131315;border:1px solid #2a2a30;border-radius:8px;text-align:center;color:#ffffff;">
          ${code}
        </div>
        <p style="color:#71717a;font-size:12px;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (!isProd) console.info(`[HoheStack Parent PIN Verification] Code for ${user.email}: ${code}`);

  return {
    success: true,
    message: `Verification code sent to ${user.email}`,
    ...(!isProd ? { devCode: code } : {}),
  };
}

export async function updateParentSettings(userId, input) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[row]] = await conn.execute(
      `SELECT audience_track, age_group, parent_pin_hash, daily_limit_minutes
      FROM users WHERE id = ? FOR UPDATE`,
      [userId],
    );
    if (!row) throw ApiError.notFound('User not found');

    const track = input.audienceTrack ?? row.audience_track;
    const age = input.ageGroup ?? row.age_group;
    const limit = input.dailyLimitMinutes === undefined ? row.daily_limit_minutes : input.dailyLimitMinutes;

    if ((track === 'adults' && age === 'under_13') || (track === 'kids' && age === 'adult')) {
      throw ApiError.badRequest('That age range does not match the selected track');
    }

    const changingPin = row.parent_pin_hash && input.newParentPin !== undefined;
    if (changingPin) {
      if (!input.emailCode) {
        throw ApiError.forbidden('Email verification code is required to change or remove the Parent PIN');
      }
      const emailOk = await consumePinEmailCode(conn, userId, input.emailCode);
      if (!emailOk) {
        throw ApiError.forbidden('Invalid or expired email verification code');
      }
    }

    const locked =
      row.parent_pin_hash &&
      ((row.audience_track === 'kids' && track !== 'kids') ||
        age !== row.age_group ||
        (row.daily_limit_minutes !== null && (limit === null || limit > row.daily_limit_minutes)));

    if (locked) {
      let authorized = false;
      if (input.emailCode) {
        authorized = await consumePinEmailCode(conn, userId, input.emailCode);
      }
      if (!authorized && input.parentPin) {
        authorized = await bcrypt.compare(input.parentPin, row.parent_pin_hash);
      }
      if (!authorized) {
        throw ApiError.forbidden('Parent PIN required');
      }
    }

    const hash =
      input.newParentPin === undefined
        ? row.parent_pin_hash
        : input.newParentPin
          ? await bcrypt.hash(input.newParentPin, env.BCRYPT_ROUNDS)
          : null;

    await conn.execute(
      `UPDATE users SET audience_track = ?, age_group = ?, daily_limit_minutes = ?, parent_pin_hash = ? WHERE id = ?`,
      [track, age, limit, hash, userId],
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function verifyParentPin(userId, value) {
  const [[row]] = await pool.execute('SELECT parent_pin_hash FROM users WHERE id = ?', [userId]);
  if (!row?.parent_pin_hash || !(await bcrypt.compare(value, row.parent_pin_hash))) {
    throw ApiError.forbidden('Incorrect PIN');
  }
}

export async function updateProfile(userId, body) {
  const {
    fullName,
    bio,
    avatarUrl,
    audienceTrack,
    ageGroup,
    dailyLimitMinutes,
    parentPin,
    newParentPin,
    emailCode,
  } = body;
  const parent = { audienceTrack, ageGroup, dailyLimitMinutes, parentPin, newParentPin, emailCode };
  if (Object.values(parent).some((v) => v !== undefined)) {
    await updateParentSettings(userId, parent);
  }

  const fields = [];
  const values = [];
  if (fullName !== undefined) { fields.push('full_name = ?'); values.push(fullName); }
  if (bio !== undefined) { fields.push('bio = ?'); values.push(bio); }
  if (avatarUrl !== undefined) { fields.push('avatar_url = ?'); values.push(avatarUrl); }

  if (fields.length > 0) {
    await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...values, userId]);
  }
  return findUserById(userId);
}

export async function changePassword(userId, currentPassword, newPassword, userAgent) {
  const user = await findUserById(userId);
  if (!user) throw ApiError.unauthorized();
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  const hash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId]);
  await revokeAllUserSessions(userId);
  return createSession(user, userAgent);
}