import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { pool } from '../../config/db.js';
import { env, isProd } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendEmail } from '../../utils/mailer.js';
import { generateOpaqueToken, sha256, signAccessToken } from '../../utils/tokens.js';
import { serializeUser, USER_SELECT } from '../../utils/serializeUser.js';

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.BCRYPT_ROUNDS);

const ROLE_NAMES = { student: 'Student', instructor: 'Instructor', admin: 'Admin' };

export async function findUserByEmail(email) {
  const [rows] = await pool.execute(`${USER_SELECT} WHERE u.email = ?`, [email]);
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const [rows] = await pool.execute(`${USER_SELECT} WHERE u.id = ?`, [id]);
  return rows[0] ?? null;
}

// Creates a refresh-token row (hash only) and returns { accessToken, refreshToken }.
export async function createSession(userRow, userAgent) {
  const user = serializeUser(userRow);
  const refreshToken = generateOpaqueToken();
  await pool.execute(
    `INSERT INTO refresh_tokens (user_id, token_hash, user_agent, expires_at)
    VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
    [user.id, sha256(refreshToken), (userAgent || '').slice(0, 255) || null, env.REFRESH_TOKEN_TTL_DAYS],
  );
  return { accessToken: signAccessToken(user), refreshToken, user };
}

async function issueEmailVerificationCode(userId, email) {
  const code = String(crypto.randomInt(100000, 1000000));
  const tokenHash = sha256(`verify:${code}`);

  await pool.execute(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
    [userId, tokenHash],
  );

  await sendEmail({
    to: email,
    subject: 'Your HoheStack Verification Code',
    text: `Your HoheStack verification code is ${code}. It expires in 30 minutes.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0b0b0c;color:#f4f4f5;border-radius:12px;">
        <h2 style="color:#c6f432;margin:0 0 12px;">HoheStack Email Verification</h2>
        <p style="color:#a1a1aa;font-size:14px;">Enter this 6-digit code to verify your account (expires in 30 minutes):</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:6px;padding:16px;margin:16px 0;background:#131315;border:1px solid #2a2a30;border-radius:8px;text-align:center;color:#ffffff;">
          ${code}
        </div>
        <p style="color:#71717a;font-size:12px;">If you did not create a HoheStack account, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (!isProd) console.log(`\n📧  [EMAIL VERIFICATION] Code for ${email}: ${code}\n`);
  return isProd ? null : code;
}

export async function register({ fullName, email, password, role }) {
  if (role === 'instructor' && !env.ALLOW_INSTRUCTOR_SIGNUP) {
    throw ApiError.forbidden('Instructor sign-up is disabled');
  }
  const [roleRows] = await pool.execute('SELECT id FROM roles WHERE name = ?', [ROLE_NAMES[role]]);
  if (!roleRows[0]) throw new ApiError(500, 'Roles are not seeded. Run: npm run seed');

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  let insertId;
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (role_id, full_name, email, password_hash, email_verified_at) VALUES (?, ?, ?, ?, NOW())',
      [roleRows[0].id, fullName, email, passwordHash],
    );
    insertId = result.insertId;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('An account with this email already exists');
    throw err;
  }

  const fullUser = await findUserById(insertId);
  return {
    requiresVerification: false,
    email,
    message: 'Account created! You can log in now.',
    user: serializeUser(fullUser),
  };
}

export async function verifyEmail({ email, code }, userAgent) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[userRow]] = await conn.execute(
      'SELECT id, status, email_verified_at FROM users WHERE email = ? LIMIT 1 FOR UPDATE',
      [email],
    );
    if (!userRow) {
      await conn.rollback();
      throw ApiError.badRequest('Invalid email or verification code');
    }
    if (userRow.status !== 'active') {
      await conn.rollback();
      throw ApiError.forbidden('This account is not active');
    }

    const tokenHash = sha256(`verify:${code}`);
    const [tokens] = await conn.execute(
      `SELECT id FROM password_reset_tokens
        WHERE user_id = ? AND token_hash = ? AND used_at IS NULL AND expires_at > NOW()
        LIMIT 1 FOR UPDATE`,
      [userRow.id, tokenHash],
    );
    if (!tokens[0]) {
      await conn.rollback();
      throw ApiError.badRequest('Invalid or expired verification code');
    }

    await conn.execute('UPDATE users SET email_verified_at = NOW(), last_login_at = NOW() WHERE id = ?', [userRow.id]);
    await conn.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [tokens[0].id]);
    await conn.commit();

    const fullUser = await findUserById(userRow.id);
    return createSession(fullUser, userAgent);
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}
export async function resendVerification(email) {
  const user = await findUserByEmail(email);
  if (!user || user.status !== 'active' || user.email_verified_at) return null;
  return issueEmailVerificationCode(user.id, user.email);
}

export async function login({ email, password }, userAgent) {
  const user = await findUserByEmail(email);
  const valid = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !valid) throw ApiError.unauthorized('Invalid email or password');
  if (user.status !== 'active') throw ApiError.forbidden('This account is not active');
  if (!user.email_verified_at) {
    throw ApiError.forbidden('Please verify your email address before logging in.');
  }

  await pool.execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
  return createSession(user, userAgent);
}

export async function rotateRefreshToken(rawToken, userAgent) {
  if (!rawToken) throw ApiError.unauthorized('No refresh token');

  const [rows] = await pool.execute(
    'SELECT id, user_id, revoked_at, (expires_at <= NOW()) AS expired FROM refresh_tokens WHERE token_hash = ?',
    [sha256(rawToken)],
  );
  const row = rows[0];
  if (!row) throw ApiError.unauthorized('Invalid session');

  if (row.revoked_at) {
    await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [row.user_id]);
    throw ApiError.unauthorized('Session expired, please log in again');
  }
  if (row.expired) throw ApiError.unauthorized('Session expired, please log in again');

  const [updated] = await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ? AND revoked_at IS NULL', [row.id]);
  if (updated.affectedRows !== 1) throw ApiError.unauthorized('Invalid session');

  const user = await findUserById(row.user_id);
  if (!user || user.status !== 'active') throw ApiError.unauthorized('Account unavailable');
  return createSession(user, userAgent);
}

export async function revokeRefreshToken(rawToken) {
  if (!rawToken) return;
  await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL', [sha256(rawToken)]);
}

export async function revokeAllUserSessions(userId) {
  await pool.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [userId]);
}

export async function requestPasswordReset(email) {
  const user = await findUserByEmail(email);
  if (!user || user.status !== 'active') return null;

  await pool.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL', [user.id]);
  const token = generateOpaqueToken(32);
  await pool.execute(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
    [user.id, sha256(token)],
  );

  const url = `${env.CLIENT_URL.replace(/\/+$/, '')}/reset-password?token=${token}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset Your HoheStack Password',
    text: `Reset your HoheStack password using this link (expires in 1 hour): ${url}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0b0b0c;color:#f4f4f5;border-radius:12px;">
        <h2 style="color:#c6f432;margin:0 0 12px;">Reset Your Password</h2>
        <p style="color:#a1a1aa;font-size:14px;">Click the button below to choose a new password. This link expires in 1 hour.</p>
        <p style="margin:24px 0;">
          <a href="${url}" style="background:#c6f432;color:#0b0b0c;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Reset Password</a>
        </p>
        <p style="color:#71717a;font-size:12px;word-break:break-all;">Or copy this link: ${url}</p>
      </div>
    `,
  });

  if (!isProd) console.log(`\n📧  [DEV MAIL] Password reset for ${user.email}:\n    ${url}\n`);
  return isProd ? null : url;
}

export async function resetPassword(token, newPassword) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      `SELECT id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE`,
      [sha256(token)],
    );
    if (!rows[0]) {
      await conn.rollback();
      throw ApiError.badRequest('This reset link is invalid or has expired');
    }
    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
    await conn.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].user_id]);
    await conn.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [rows[0].id]);
    await conn.execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [rows[0].user_id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}