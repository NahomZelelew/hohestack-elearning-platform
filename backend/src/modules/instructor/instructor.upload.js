import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { ApiError } from '../../utils/ApiError.js';

export const UPLOADS_ROOT = process.env.VERCEL
  ? path.resolve('/tmp', 'uploads')
  : path.resolve(process.cwd(), 'uploads');

export const uploadRoot = UPLOADS_ROOT;

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const RESOURCE_TYPES = new Set([
  ...IMAGE_TYPES,
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

function makeUploader({ dir, field, maxBytes, allowed }) {
  const dest = path.join(UPLOADS_ROOT, dir);
  fs.mkdirSync(dest, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: dest,
      filename: (req, file, cb) => {
        let ext = path.extname(file.originalname).toLowerCase();
        if (!/^\.[a-z0-9]{1,8}$/.test(ext)) ext = '';
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
      },
    }),
    limits: { fileSize: maxBytes, files: 1 },
    fileFilter: (req, file, cb) =>
      allowed.has(file.mimetype)
        ? cb(null, true)
        : cb(new ApiError(415, `Unsupported file type: ${file.mimetype}`)),
  }).single(field);

  return (req, res, next) =>
    upload(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        return next(new ApiError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400, err.message));
      }
      return next(err);
    });
}

export const uploadThumbnail = makeUploader({
  dir: 'thumbnails',
  field: 'thumbnail',
  maxBytes: 5 * 1024 * 1024,
  allowed: IMAGE_TYPES,
});

export const uploadResource = makeUploader({
  dir: 'resources',
  field: 'file',
  maxBytes: 20 * 1024 * 1024,
  allowed: RESOURCE_TYPES,
});
