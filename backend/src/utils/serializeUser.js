export function serializeUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: String(row.role_name).toLowerCase(),
    avatarUrl: row.avatar_url,
    bio: row.bio,
    audienceTrack: row.audience_track ?? null,
    ageGroup: row.age_group ?? null,
    hasParentPin: Boolean(row.has_parent_pin),
    dailyLimitMinutes: row.daily_limit_minutes ?? null,
    createdAt: row.created_at,
  };
}

export const USER_SELECT = `
  SELECT u.id, u.full_name, u.email, u.password_hash, u.avatar_url, u.bio, u.status,
  u.audience_track, u.age_group, u.daily_limit_minutes,
  (u.parent_pin_hash IS NOT NULL) AS has_parent_pin,
  u.created_at, r.name AS role_name
  FROM users u
  JOIN roles r ON r.id = u.role_id
`;
