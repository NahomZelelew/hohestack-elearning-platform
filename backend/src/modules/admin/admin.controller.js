import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import * as adminService from './admin.service.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

function parseId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw ApiError.badRequest(`Invalid ${label}`);
  }
  return id;
}

const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

function oneOf(value, allowed, label) {
  const v = str(value);
  if (v === undefined) return undefined;
  if (!allowed.includes(v)) {
    throw ApiError.badRequest(`Invalid ${label}. Allowed: ${allowed.join(', ')}`);
  }
  return v;
}

export const getStats = asyncHandler(async (_req, res) => {
  ok(res, await adminService.getPlatformStats());
});

export const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers({
    q: str(req.query.q),
    role: oneOf(req.query.role, ['student', 'instructor', 'admin'], 'role'),
    status: oneOf(req.query.status, ['active', 'suspended'], 'status'),
  });
  ok(res, data);
});

export const updateUser = asyncHandler(async (req, res) => {
  const targetUserId = parseId(req.params.userId, 'user id');
  const data = await adminService.updateUserByAdmin(req.user.id, targetUserId, req.body);
  ok(res, data);
});

export const listCourses = asyncHandler(async (req, res) => {
  const data = await adminService.listCourses({
    q: str(req.query.q),
    status: oneOf(req.query.status, ['draft', 'published', 'archived'], 'status'),
  });
  ok(res, data);
});

export const updateCourse = asyncHandler(async (req, res) => {
  const courseId = parseId(req.params.courseId, 'course id');
  ok(res, await adminService.updateCourseByAdmin(courseId, req.body));
});

export const listCertificates = asyncHandler(async (req, res) => {
  ok(res, await adminService.listCertificates({ q: str(req.query.q) }));
});

export const revokeCertificate = asyncHandler(async (req, res) => {
  const code = str(req.params.code);
  if (!code) throw ApiError.badRequest('Invalid certificate code');
  ok(res, await adminService.toggleCertificateRevoke(code, req.body));
});

export const listReports = asyncHandler(async (req, res) => {
  const data = await adminService.listContentReports({
    status: oneOf(req.query.status, ['open', 'resolved', 'dismissed'], 'status'),
  });
  ok(res, data);
});

export const resolveReport = asyncHandler(async (req, res) => {
  const reportId = parseId(req.params.reportId, 'report id');
  ok(res, await adminService.resolveContentReport(req.user.id, reportId, req.body));
});

export const createReport = asyncHandler(async (req, res) => {
  ok(res, await adminService.createContentReport(req.user.id, req.body), 201);
});
