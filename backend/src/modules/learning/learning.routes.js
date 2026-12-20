import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import {
  enroll,
  listMyEnrollments,
  getCourseOutline,
  getLesson,
  setLessonCompletion,
  dropEnrollment,
} from './learning.controller.js';

const router = Router();

router.post('/courses/:courseId/enroll', authenticate, enroll);
router.get('/me/enrollments', authenticate, listMyEnrollments);
router.get('/me/courses/:courseId/learn', authenticate, getCourseOutline);
router.get('/me/courses/:courseId/lessons/:lessonId', authenticate, getLesson);
router.post('/me/courses/:courseId/lessons/:lessonId/complete', authenticate, setLessonCompletion);
router.delete('/me/enrollments/:courseId', authenticate, dropEnrollment);

export default router;
