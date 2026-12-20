import { Router } from 'express';
import {
  listCategories,
  listCourses,
  getCourse,
  getPreviewLesson,
} from './catalogController.js';


const router = Router();

// public, no authenticate middleware
router.get('/categories', listCategories);
router.get('/courses', listCourses);
router.get('/courses/:slug', getCourse);
router.get('/courses/:slug/lessons/:lessonSlug/preview', getPreviewLesson);

export default router;
