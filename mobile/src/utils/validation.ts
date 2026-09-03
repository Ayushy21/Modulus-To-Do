import { z } from 'zod';

/**
 * Zod schemas shared by React Hook Form resolvers.
 *
 * These mirror the backend DTO rules so the user gets immediate, local feedback
 * and the server never has to reject something the form could have caught. The
 * server still validates everything — this is convenience, not the guarantee.
 */

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Please enter a valid email address');

/** Same policy as RegisterDto: 8+ characters, at least one letter and one number. */
const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(80, 'Name is too long'),
    email,
    password: strongPassword,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  // Attached to confirmPassword so the message renders under the right field.
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const taskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .max(120, 'Title must be at most 120 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be at most 2000 characters')
      .optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']),
    category: z.string().trim().max(40, 'Category must be at most 40 characters').optional(),
    tags: z
      .array(z.string().trim().min(1).max(24, 'Each tag must be at most 24 characters'))
      .max(10, 'A task can have at most 10 tags'),
    /** ISO strings; the pickers produce them and the API consumes them directly. */
    scheduledAt: z.string().optional(),
    deadline: z.string().optional(),
  })
  .refine(
    (values) => {
      if (!values.scheduledAt || !values.deadline) {
        return true;
      }
      return new Date(values.deadline).getTime() >= new Date(values.scheduledAt).getTime();
    },
    {
      message: 'Deadline must be at or after the scheduled time',
      path: ['deadline'],
    },
  );

export type TaskFormValues = z.infer<typeof taskSchema>;

/**
 * Cleans a raw tag typed by the user: trims, strips the decorative `#`, and
 * caps the length. Returns null when nothing usable is left, which is how the
 * form silently ignores an empty tag submission.
 */
export const normaliseTagInput = (raw: string): string | null => {
  const tag = raw.trim().replace(/^#+/, '').trim().slice(0, 24);
  return tag.length ? tag : null;
};

/** Case-insensitive duplicate check used before appending a tag. */
export const containsTag = (tags: string[], candidate: string): boolean =>
  tags.some((tag) => tag.toLowerCase() === candidate.toLowerCase());
