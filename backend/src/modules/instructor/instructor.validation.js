import { ApiError } from '../../utils/ApiError.js';

const bad = (msg) => new ApiError(400, msg);

export const toId = (value, label = 'id') => {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw bad(`Invalid ${label}`);
  return n;
};

function text(body, key, { max, required = false, nullable = false }) {
  const raw = body[key];
  if (raw === undefined) {
    if (required) throw bad(`${key} is required`);
    return undefined;
  }
  if (raw === null) {
    if (nullable) return null;
    throw bad(`${key} cannot be null`);
  }
  if (typeof raw !== 'string') throw bad(`${key} must be a string`);
  const val = raw.trim();
  if (required && !val) throw bad(`${key} is required`);
  if (max && val.length > max) throw bad(`${key} must be at most ${max} characters`);
  if (!val && nullable) return null;
  return val;
}

function int(body, key, { min, max, required = false, nullable = false }) {
  const raw = body[key];
  if (raw === undefined) {
    if (required) throw bad(`${key} is required`);
    return undefined;
  }
  if (raw === null || raw === '') {
    if (nullable) return null;
    throw bad(`${key} cannot be empty`);
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw bad(`${key} must be an integer between ${min} and ${max}`);
  }
  return n;
}

function bool(body, key) {
  const raw = body[key];
  if (raw === undefined) return undefined;
  if (raw === true || raw === 1 || raw === '1' || raw === 'true') return 1;
  if (raw === false || raw === 0 || raw === '0' || raw === 'false') return 0;
  throw bad(`${key} must be a boolean`);
}

function oneOf(body, key, list, required = false) {
  const raw = body[key];
  if (raw === undefined) {
    if (required) throw bad(`${key} is required`);
    return undefined;
  }
  if (!list.includes(raw)) throw bad(`${key} must be one of: ${list.join(', ')}`);
  return raw;
}

const compact = (obj, partial) => {
  const out = Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
  if (partial && Object.keys(out).length === 0) throw bad('No fields to update');
  return out;
};

export function parseObjectives(value) {
  if (!Array.isArray(value)) throw bad('objectives must be an array of strings');
  if (value.length > 20) throw bad('A course can have at most 20 objectives');
  return value.map((o, i) => {
    if (typeof o !== 'string' || !o.trim()) throw bad(`objectives[${i}] must be a non-empty string`);
    if (o.trim().length > 300) throw bad(`objectives[${i}] must be at most 300 characters`);
    return o.trim();
  });
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function youtubeUrl(body, key) {
  const val = text(body, key, { max: 500, nullable: true });
  if (val === undefined || val === null) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:') throw new Error();
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let id = null;
    if (host === 'youtu.be') {
      id = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
    } else if (host === 'youtube.com') {
      if (parsed.pathname === '/watch') id = parsed.searchParams.get('v');
      else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.split('/')[2];
      }
    }
    if (!id || !YOUTUBE_ID_RE.test(id)) throw new Error();
    return val;
  } catch {
    throw bad(`${key} must be a valid YouTube video URL (https://youtube.com... or youtu.be/...)`);
  }
}

export function parseCourse(body = {}, partial = false) {
  const data = compact(
    {
      title: text(body, 'title', { max: 200, required: !partial }),
      short_description: text(body, 'short_description', { max: 300, required: !partial }),
      description: text(body, 'description', { max: 200000, nullable: true }),
      category_id: int(body, 'category_id', { min: 1, max: 4294967295, required: !partial }),
      difficulty: oneOf(body, 'difficulty', ['beginner', 'intermediate', 'advanced']),
      audience: oneOf(body, 'audience', ['kids', 'adults', 'all']),
      story_theme: text(body, 'story_theme', { max: 100, nullable: true }),
      estimated_duration_minutes: int(body, 'estimated_duration_minutes', {
        min: 0, max: 100000, nullable: true,
      }),
      pass_percentage: int(body, 'pass_percentage', { min: 1, max: 100 }),
      is_featured: bool(body, 'is_featured'),
    },
    partial
  );
  if (!partial && body.objectives !== undefined) data.objectives = parseObjectives(body.objectives);
  return data;
}

export function parseStatus(body = {}) {
  return oneOf(body, 'status', ['draft', 'published', 'archived'], true);
}

export function parseModule(body = {}, partial = false) {
  return compact(
    {
      title: text(body, 'title', { max: 200, required: !partial }),
      description: text(body, 'description', { max: 500, nullable: true }),
    },
    partial
  );
}

export function parseLesson(body = {}, partial = false) {
  return compact(
    {
      title: text(body, 'title', { max: 200, required: !partial }),
      content: text(body, 'content', { max: 500000, required: !partial }),
      video_url: youtubeUrl(body, 'video_url'),
      story_intro: text(body, 'story_intro', { max: 5000, nullable: true }),
      estimated_minutes: int(body, 'estimated_minutes', { min: 0, max: 65535, nullable: true }),
      is_preview: bool(body, 'is_preview'),
      status: oneOf(body, 'status', ['draft', 'published']),
    },
    partial
  );
}

export function parseIdList(body = {}) {
  const ids = body.ids;
  if (!Array.isArray(ids) || ids.length === 0) throw bad('ids must be a non-empty array');
  const parsed = ids.map((i) => toId(i, 'id in ids'));
  if (new Set(parsed).size !== parsed.length) throw bad('ids must not contain duplicates');
  return parsed;
}

export function parseResourceTitle(body = {}) {
  return text(body, 'title', { max: 200 });
}