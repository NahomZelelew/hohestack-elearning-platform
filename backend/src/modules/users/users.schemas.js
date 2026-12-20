import { z } from 'zod';
import { passwordSchema } from '../auth/auth.schemas.js';

const emptyToNull = (v) => (typeof v === 'string' && v.trim() === '' ? null : v);
const pinSchema = z.string().regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits');
const emailCodeSchema = z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits');

export const verifyPinSchema = z.object({ pin: pinSchema }).strict();

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Name is too short').max(120).optional(),
    bio: z.preprocess(emptyToNull, z.string().trim().max(2000).nullable()).optional(),
    avatarUrl: z.preprocess(emptyToNull, z.string().trim().url('Enter a valid URL').max(500).nullable()).optional(),
    audienceTrack: z.enum(['kids', 'adults']).optional(),
    ageGroup: z.enum(['under_13', 'teen', 'adult']).optional(),
    dailyLimitMinutes: z.number().int().min(15).max(180).nullable().optional(),
    parentPin: pinSchema.optional(),
    newParentPin: pinSchema.nullable().optional(),
    emailCode: emailCodeSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(200),
  newPassword: passwordSchema,
});