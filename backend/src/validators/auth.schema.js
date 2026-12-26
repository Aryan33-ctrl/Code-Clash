import { z } from 'zod';

/**
 * Zod schemas for authentication endpoints.
 */

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(24, 'Username must be at most 24 characters')
  .regex(/^[a-z0-9_]+$/, 'Username may only contain lowercase letters, numbers, and underscores');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email address')
  .max(255);

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required')
  .max(40, 'Display name must be at most 40 characters');

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  displayName: displayNameSchema.optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required').max(255),
  password: z.string().min(1, 'Password is required').max(128),
});

export const verifyEmailSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits'),
});

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

const safeAvatarUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val.startsWith('data:image/')) {
        return (
          val.length <= 350000 &&
          /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val)
        );
      }
      if (val.startsWith('https://') || val.startsWith('http://')) {
        if (val.length > 2048) return false;
        try {
          const url = new URL(val);
          return url.protocol === 'https:' || url.protocol === 'http:';
        } catch {
          return false;
        }
      }
      return false;
    },
    'Avatar must be a PNG, JPEG, WebP, or GIF image (or valid http/https URL)'
  );

export const updateProfileSchema = z.object({
  avatarUrl: safeAvatarUrlSchema.nullable(),
});
