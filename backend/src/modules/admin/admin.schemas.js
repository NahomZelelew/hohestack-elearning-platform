import { z } from 'zod';

const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === '' ? undefined : v));

export const updateUserSchema = z
  .object({
    role: z.enum(['student', 'instructor', 'admin']).optional(),
    status: z.enum(['active', 'suspended']).optional(),
  })
  .refine((v) => v.role !== undefined || v.status !== undefined, {
    message: 'Provide at least one of: role, status',
  });

export const updateCourseSchema = z
  .object({
    status: z.enum(['draft', 'published', 'archived']).optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((v) => v.status !== undefined || v.isFeatured !== undefined, {
    message: 'Provide at least one of: status, isFeatured',
  });

export const revokeCertificateSchema = z
  .object({
    revoke: z.boolean(),
    reason: optionalText(500),
  })
  .superRefine((v, ctx) => {
    if (v.revoke === true && !v.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'A reason is required when revoking a certificate',
      });
    }
  });

export const createReportSchema = z.object({
  targetType: z.enum(['course', 'lesson', 'exercise', 'quiz']),
  targetId: z.coerce.number().int().positive(),
  reason: z.string().trim().min(3, 'Reason is too short').max(255),
  details: optionalText(2000),
});

export const resolveReportSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  adminNotes: optionalText(2000),
});
