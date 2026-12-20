import { ApiError } from '../../utils/ApiError.js';
import * as service from './instructor.service.js';
import * as v from './instructor.validation.js';

const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const send = (res, data, status = 200) => res.status(status).json({ data });
const requireFile = (req) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded');
  return req.file;
};

/* courses */
export const listCourses = handle(async (req, res) => send(res, await service.listCourses(req.user)));

export const getCourse = handle(async (req, res) =>
  send(res, await service.getCourse(req.user, v.toId(req.params.courseId, 'courseId'))));

export const createCourse = handle(async (req, res) =>
  send(res, await service.createCourse(req.user, v.parseCourse(req.body)), 201));

export const updateCourse = handle(async (req, res) =>
  send(res, await service.updateCourse(req.user, v.toId(req.params.courseId, 'courseId'), v.parseCourse(req.body, true))));

export const uploadThumbnail = handle(async (req, res) =>
  send(res, await service.setThumbnail(req.user, v.toId(req.params.courseId, 'courseId'), requireFile(req))));

export const setStatus = handle(async (req, res) =>
  send(res, await service.setStatus(req.user, v.toId(req.params.courseId, 'courseId'), v.parseStatus(req.body))));

export const deleteCourse = handle(async (req, res) => {
  await service.deleteCourse(req.user, v.toId(req.params.courseId, 'courseId'));
  res.status(204).end();
});

export const replaceObjectives = handle(async (req, res) =>
  send(res, await service.replaceObjectives(req.user, v.toId(req.params.courseId, 'courseId'), v.parseObjectives(req.body?.objectives))));

/* modules */
export const createModule = handle(async (req, res) =>
  send(res, await service.createModule(req.user, v.toId(req.params.courseId, 'courseId'), v.parseModule(req.body)), 201));

export const updateModule = handle(async (req, res) =>
  send(res, await service.updateModule(req.user, v.toId(req.params.moduleId, 'moduleId'), v.parseModule(req.body, true))));

export const reorderModules = handle(async (req, res) =>
  send(res, await service.reorderModules(req.user, v.toId(req.params.courseId, 'courseId'), v.parseIdList(req.body))));

export const deleteModule = handle(async (req, res) => {
  await service.deleteModule(req.user, v.toId(req.params.moduleId, 'moduleId'));
  res.status(204).end();
});

/* lessons */
export const createLesson = handle(async (req, res) =>
  send(res, await service.createLesson(req.user, v.toId(req.params.moduleId, 'moduleId'), v.parseLesson(req.body)), 201));

export const getLesson = handle(async (req, res) =>
  send(res, await service.getLesson(req.user, v.toId(req.params.lessonId, 'lessonId'))));

export const updateLesson = handle(async (req, res) =>
  send(res, await service.updateLesson(req.user, v.toId(req.params.lessonId, 'lessonId'), v.parseLesson(req.body, true))));

export const reorderLessons = handle(async (req, res) =>
  send(res, await service.reorderLessons(req.user, v.toId(req.params.moduleId, 'moduleId'), v.parseIdList(req.body))));

export const deleteLesson = handle(async (req, res) => {
  await service.deleteLesson(req.user, v.toId(req.params.lessonId, 'lessonId'));
  res.status(204).end();
});

/* resources */
export const addResource = handle(async (req, res) =>
  send(res, await service.addResource(req.user, v.toId(req.params.lessonId, 'lessonId'), requireFile(req), v.parseResourceTitle(req.body)), 201));

export const deleteResource = handle(async (req, res) => {
  await service.deleteResource(req.user, v.toId(req.params.resourceId, 'resourceId'));
  res.status(204).end();
});
