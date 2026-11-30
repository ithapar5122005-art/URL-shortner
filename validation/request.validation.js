import {z} from 'zod';

const emailSchema = z.string()
    .trim()
    .email('A valid email is required.')
    .max(255, 'Email must be at most 255 characters.')
    .transform((email) => email.toLowerCase());

const passwordSchema = z.string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be at most 128 characters.');

export const signupPostRequestBodySchema = z.object({
    firstname: z.string().trim().min(1, 'First name is required.').max(55),
    lastname: z.string().trim().max(55).optional(),
    email: emailSchema,
    password: passwordSchema,
});

export const loginPostRequestBodySchema = z.object({
    email: emailSchema,
    password: passwordSchema,
});

export const shortenPostRequestBodySchema = z.object({
    url: z.string()
        .trim()
        .url('A valid URL is required.')
        .refine((value) => {
            try {
                return ['http:', 'https:'].includes(new URL(value).protocol);
            } catch {
                return false;
            }
        }, {
            message: 'URL must use HTTP or HTTPS.',
        }),
    code: z.string()
        .trim()
        .min(3, 'Custom codes must be at least 3 characters.')
        .max(64, 'Custom codes must be at most 64 characters.')
        .regex(/^[A-Za-z0-9_-]+$/, 'Custom codes may contain only letters, numbers, hyphens, and underscores.')
        .optional(),
});

export const urlIdSchema = z.string().uuid();
