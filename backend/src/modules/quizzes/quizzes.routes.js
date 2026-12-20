import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as controller from './quizzes.controller.js';
import {
  courseIdParamsSchema,
  quizIdParamsSchema,
  questionIdParamsSchema,
  attemptIdParamsSchema,
  createQuizSchema,
  updateQuizSchema,
  createQuestionSchema,
  updateQuestionSchema,
  submitAttemptSchema,
} from './quizzes.schemas.js';

const router = Router();

const instructorOrAdmin = (req, _res, next) =>
  ['instructor', 'admin'].includes(req.user?.role)
    ? next()
    : next(ApiError.forbidden('Instructor access required'));

    // Instructor

router.get(
  '/instructor/courses/:courseId/quizzes',
  authenticate,
  instructorOrAdmin,
  validate(courseIdParamsSchema, 'params'),
  asyncHandler(controller.listInstructorQuizzes)
);

router.post(
  '/instructor/courses/:courseId/quizzes',
  authenticate,
  instructorOrAdmin,
  validate(courseIdParamsSchema, 'params'),
  validate(createQuizSchema, 'body'),
  asyncHandler(controller.createQuiz)
);

router.patch(
  '/instructor/quizzes/:quizId',
  authenticate,
  instructorOrAdmin,
  validate(quizIdParamsSchema, 'params'),
  validate(updateQuizSchema, 'body'),
  asyncHandler(controller.updateQuiz)
);

router.delete(
  '/instructor/quizzes/:quizId',
  authenticate,
  instructorOrAdmin,
  validate(quizIdParamsSchema, 'params'),
  asyncHandler(controller.deleteQuiz)
);

router.post(
  '/instructor/quizzes/:quizId/questions',
  authenticate,
  instructorOrAdmin,
  validate(quizIdParamsSchema, 'params'),
  validate(createQuestionSchema, 'body'),
  asyncHandler(controller.createQuestion)
);

router.patch(
  '/instructor/questions/:questionId',
  authenticate,
  instructorOrAdmin,
  validate(questionIdParamsSchema, 'params'),
  validate(updateQuestionSchema, 'body'),
  asyncHandler(controller.updateQuestion)
);

router.delete(
  '/instructor/questions/:questionId',
  authenticate,
  instructorOrAdmin,
  validate(questionIdParamsSchema, 'params'),
  asyncHandler(controller.deleteQuestion)
);

// student

router.get(
  '/me/courses/:courseId/quizzes',
  authenticate,
  validate(courseIdParamsSchema, 'params'),
  asyncHandler(controller.listStudentQuizzes)
);

router.post(
  '/me/quizzes/:quizId/attempts',
  authenticate,
  validate(quizIdParamsSchema, 'params'),
  asyncHandler(controller.startAttempt)
);

router.post(
  '/me/quiz-attempts/:attemptId/submit',
  authenticate,
  validate(attemptIdParamsSchema, 'params'),
  validate(submitAttemptSchema, 'body'),
  asyncHandler(controller.submitAttempt)
);

router.get(
  '/me/quiz-attempts/:attemptId',
  authenticate,
  validate(attemptIdParamsSchema, 'params'),
  asyncHandler(controller.getAttemptReview)
);

export { router as quizRoutes };
export default router;
