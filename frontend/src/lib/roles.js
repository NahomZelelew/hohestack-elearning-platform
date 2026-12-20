export const ROLES = { STUDENT: 'student', INSTRUCTOR: 'instructor', ADMIN: 'admin' };

export const ROLE_HOME = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
};

export const roleHome = (role) => ROLE_HOME[role] ?? '/login';
