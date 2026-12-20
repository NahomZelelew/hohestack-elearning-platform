import { z } from 'zod';

// params
const idParam = z.coerce.number().int().positive();

export const courseIdParamsSchema = z.object({ courseId: idParam });
export const quizIdParamsSchema = z.object({ quizId: idParam });
export const questionIdParamsSchema = z.object({ questionId: idParam });
export const attemptIdParamsSchema = z.object({ attemptId: idParam });

// quizzes
const id = z.number().int().positive();

const quizFields = {
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).nullable().optional(),
  moduleId: id.nullable().optional(),
  timeLimitMinutes: z.number().int().min(1).max(65535).nullable().optional(),
  passPercentage: z.number().int().min(0).max(100).optional(),
  maxAttempts: z.number().int().min(1).max(255).nullable().optional(),
  isRequired: z.boolean().optional(),
  shuffleQuestions: z.boolean().optional(),
};

export const createQuizSchema = z.object(quizFields);

export const updateQuizSchema = z
  .object({
    ...quizFields,
    status: z.enum(['draft', 'published']),
  })
  .partial()
  .refine((body) => Object.values(body).some((v) => v !== undefined), {
    message: 'Provide at least one field to update',
  });

// questions
const questionType = z.enum(['multiple_choice', 'true_false', 'short_answer']);

const optionSchema = z.object({
  body: z.string().trim().min(1).max(500),
  isCorrect: z.boolean().optional().default(false),
  position: z.number().int().min(0).max(65535).optional(),
});

const acceptedAnswerSchema = z.object({
  answerText: z.string().trim().min(1).max(500),
  caseSensitive: z.boolean().optional().default(false),
});

const questionFields = {
  questionType,
  body: z.string().trim().min(1).max(5000),
  explanation: z.string().trim().max(1000).nullable().optional(),
  points: z.number().int().min(1).max(1000).optional(),
  position: z.number().int().min(0).max(65535).optional(),
  options: z.array(optionSchema).max(10).optional(),
  acceptedAnswers: z.array(acceptedAnswerSchema).max(20).optional(),
};

export const createQuestionSchema = z.object(questionFields);

export const updateQuestionSchema = z
  .object(questionFields)
  .partial()
  .refine((body) => Object.values(body).some((v) => v !== undefined), {
    message: 'Provide at least one field to update',
  });
// attempts
const submittedAnswerSchema = z.object({
  questionId: id,
  selectedOptionId: id.nullable().optional(),
  answerText: z.string().trim().max(1000).nullable().optional(),
});

export const submitAttemptSchema = z
  .object({
    answers: z.array(submittedAnswerSchema).max(500),
  })
  .superRefine((body, ctx) => {
    const seen = new Set();
    body.answers.forEach((a, i) => {
      if (seen.has(a.questionId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['answers', i, 'questionId'],
          message: 'Duplicate questionId',
        });
      }
      seen.add(a.questionId);
    });
  });
