import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';
import { env, isProd } from '../src/config/env.js';

if (isProd) {
  console.error('❌ Refusing to seed known test passwords when NODE_ENV=production.');
  process.exit(1);
}

const PASSWORD = 'Password123!';

const ROLES = [
  ['Student', 'Enrolls in courses, practices code, takes quizzes, earns certificates'],
  ['Instructor', 'Creates and manages courses, lessons, exercises and quizzes'],
  ['Admin', 'Manages users, courses, categories, platform settings and reports'],
];

const USERS = [
  { role: 'Admin', fullName: 'Test Admin', email: 'admin@elearning.test' },
  { role: 'Instructor', fullName: 'Test Instructor', email: 'instructor@elearning.test' },
  { role: 'Student', fullName: 'Test Student', email: 'student@elearning.test' },
];

try {
  for (const [name, description] of ROLES) {
    await pool.execute(
      'INSERT INTO roles (name, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE description = VALUES(description)',
      [name, description],
    );
  }

  const passwordHash = await bcrypt.hash(PASSWORD, env.BCRYPT_ROUNDS);
  for (const u of USERS) {
    const [[role]] = await pool.execute('SELECT id FROM roles WHERE name = ?', [u.role]);
    await pool.execute(
      `INSERT INTO users (role_id, full_name, email, password_hash, status, email_verified_at)
        VALUES (?, ?, ?, ?, 'active', NOW())
        ON DUPLICATE KEY UPDATE role_id = VALUES(role_id), full_name = VALUES(full_name),password_hash = VALUES(password_hash), status = 'active'`,
      [role.id, u.fullName, u.email, passwordHash],
    );
  }

  console.log('✅ Seed complete. Test accounts:\n');
  console.table(USERS.map((u) => ({ role: u.role, email: u.email, password: PASSWORD })));
} catch (err) {
  console.error('❌ Seed failed:', err.message);
  console.error('   → Did you run "npm run db:init" first?');
  process.exitCode = 1;
} finally {
  await pool.end();
}
