import { ApiError } from '../../utils/ApiError.js';
import * as learningService from './learning.service.js';

function parseId(value, name) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError(400, `Invalid ${name}`);
  }
  return id;
}

export async function enroll(req, res, next) {
  try {
    const courseId = parseId(req.params.courseId, 'course id');
    const { enrollment, created } = await learningService.enrollInCourse(req.user.id, courseId);
    res.status(created ? 201 : 200).json({ data: enrollment });
  } catch (err) {
    next(err);
  }
}

export async function listMyEnrollments(req, res, next) {
  try {
    const data = await learningService.listMyEnrollments(req.user.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getCourseOutline(req, res, next) {
  try {
    const courseId = parseId(req.params.courseId, 'course id');
    const data = await learningService.getCourseOutline(req.user.id, courseId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getLesson(req, res, next) {
  try {
    const courseId = parseId(req.params.courseId, 'course id');
    const lessonId = parseId(req.params.lessonId, 'lesson id');
    const data = await learningService.getLesson(req.user.id, courseId, lessonId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function setLessonCompletion(req, res, next) {
  try {
    const courseId = parseId(req.params.courseId, 'course id');
    const lessonId = parseId(req.params.lessonId, 'lesson id');

    const completed = req.body?.completed;
    if (completed !== undefined && typeof completed !== 'boolean') {
      throw new ApiError(400, '"completed" must be true or false');
    }

    const data = await learningService.setLessonCompletion(req.user.id, courseId, lessonId, completed);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function dropEnrollment(req, res, next) {
  try {
    const courseId = parseId(req.params.courseId, 'course id');
    const data = await learningService.dropEnrollment(req.user.id, courseId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
