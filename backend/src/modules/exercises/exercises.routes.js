import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import * as controller from './exercises.controller.js';
import * as schema from './exercises.schemas.js';

const router = Router();

const requireInstructor = (req, res, next) =>
  ['instructor', 'admin'].includes(req.user.role)
    ? next()
    : next(ApiError.forbidden('Instructor access required'));

const instructor = [authenticate, requireInstructor];
const courseId = validate(schema.courseParams, 'params');
const exerciseId = validate(schema.exerciseParams, 'params');

router.get('/me/courses/:courseId/exercises',
  authenticate, courseId, validate(schema.listQuery, 'query'), controller.listForStudent);
router.post('/me/exercises/:exerciseId/submit',
  authenticate, exerciseId, validate(schema.submitBody, 'body'), controller.submit);

router.get('/instructor/courses/:courseId/exercises',
  instructor, courseId, controller.listForInstructor);
router.post('/instructor/courses/:courseId/exercises',
  instructor, courseId, validate(schema.createBody, 'body'), controller.create);
router.patch('/instructor/exercises/:exerciseId',
  instructor, exerciseId, validate(schema.updateBody, 'body'), controller.update);
router.delete('/instructor/exercises/:exerciseId',
  instructor, exerciseId, controller.remove);

export default router;
