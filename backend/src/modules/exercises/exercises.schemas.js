import { z } from 'zod';

const id = z.coerce.number().int().positive();
const text = z.string().max(65535);
const json = z.union([z.record(z.string(), z.any()), z.array(z.any())]).nullable();
const checkConfigSchema = z.object({
  tests: z.array(z.record(z.string(), z.any())).default([]),
});

export const courseParams = z.object({ courseId: id });
export const exerciseParams = z.object({ exerciseId: id });
export const listQuery = z.object({ lessonId: id.optional() });

export const submitBody = z.object({
  html: text.default(''),
  css: text.default(''),
  js: text.default(''),
  passed: z.boolean(),
  score: z.number(),
  testResults: json.default(null),
  feedback: z.string().max(5000).nullable().default(null),
});

const fields = z.object({
  lessonId: z.number().int().positive().nullable(),
  title: z.string().trim().min(1).max(200),
  instructions: text.min(1),
  exerciseType: z.enum(['html_css_js', 'javascript_function', 'output_match']),
  starterHtml: text.nullable(),
  starterCss: text.nullable(),
  starterJs: text.nullable(),
  solutionHtml: text.nullable(),
  solutionCss: text.nullable(),
  solutionJs: text.nullable(),
  checkConfig: checkConfigSchema,
  hint: text.nullable(),
  points: z.number().int().min(0).max(1000),
  position: z.number().int().min(0),
  isRequired: z.boolean(),
  status: z.enum(['draft', 'published']),
});

export const createBody = fields.partial().required({
  title: true,
  instructions: true,
  exerciseType: true,
});

export const updateBody = fields
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');