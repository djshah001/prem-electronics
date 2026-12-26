import { z } from 'zod';

export const contactSubmissionSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your full name.').max(100),
    email: z.string().trim().email('Please enter a valid email address.').max(255),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    subject: z.string().trim().min(2, 'Please select a subject.').max(120).default('General Inquiry'),
    message: z.string().trim().min(5, 'Please enter a message of at least 5 characters.').max(3000),
  })
  .strict();

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;
