import { Router } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { authenticate } from '../../middleware/authenticate.js';
import * as c from './instructor.controller.js';
import { uploadThumbnail, uploadResource } from './instructor.upload.js';

const requireInstructor = (req, res, next) =>
  ['instructor', 'admin'].includes(String(req.user?.role || '').toLowerCase())
    ? next()
    : next(new ApiError(403, 'Instructor access required'));

const studio = Router();
studio.use(authenticate, requireInstructor);

// courses
studio.get('/courses', c.listCourses);
studio.post('/courses', c.createCourse);
studio.get('/courses/:courseId', c.getCourse);
studio.patch('/courses/:courseId', c.updateCourse);
studio.delete('/courses/:courseId', c.deleteCourse);
studio.post('/courses/:courseId/thumbnail', uploadThumbnail, c.uploadThumbnail);
studio.patch('/courses/:courseId/status', c.setStatus);
studio.put('/courses/:courseId/objectives', c.replaceObjectives);

// modules
studio.post('/courses/:courseId/modules', c.createModule);
studio.put('/courses/:courseId/modules/reorder', c.reorderModules);
studio.patch('/modules/:moduleId', c.updateModule);
studio.delete('/modules/:moduleId', c.deleteModule);

// lessons
studio.post('/modules/:moduleId/lessons', c.createLesson);
studio.put('/modules/:moduleId/lessons/reorder', c.reorderLessons);
studio.get('/lessons/:lessonId', c.getLesson);
studio.patch('/lessons/:lessonId', c.updateLesson);
studio.delete('/lessons/:lessonId', c.deleteLesson);

// resources
studio.post('/lessons/:lessonId/resources', uploadResource, c.addResource);
studio.delete('/resources/:resourceId', c.deleteResource);

export const instructorRoutes = Router().use('/instructor', studio);
