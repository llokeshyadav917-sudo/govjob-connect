import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const url = z.string().url().refine((value) => {
  const parsed = new URL(value);
  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
}, 'URL must use HTTP or HTTPS');

export const jobMutationSchema = z.object({
  organization: z.string().trim().min(1).max(300),
  department: z.string().trim().max(300).optional().or(z.literal('')),
  title: z.string().trim().min(1).max(300),
  state: z.enum(['TS', 'AP']),
  vacancyCount: z.coerce.number().int().min(0).optional(),
  qualifications: z.array(z.string().trim().min(1).max(500)).max(100).optional(),
  ageLimit: z.object({
    minimum: z.coerce.number().int().min(0).optional(),
    maximum: z.coerce.number().int().min(0).optional()
  }).optional(),
  ageRelaxation: z.string().trim().max(1000).optional(),
  salary: z.string().trim().max(1000).optional(),
  applicationFee: z.array(z.object({
    category: z.string().trim().max(200).optional(),
    amount: z.string().trim().max(200).optional(),
    notes: z.string().trim().max(1000).optional()
  })).max(50).optional(),
  selectionProcess: z.array(z.string().trim().min(1).max(500)).max(100).optional(),
  importantDates: z.array(z.object({
    label: z.string().trim().max(200),
    date: dateOnly
  })).max(100).optional(),
  releaseDate: dateOnly.optional(),
  applicationDeadline: dateOnly.optional(),
  officialNotificationUrl: url,
  applicationUrl: url.optional(),
  guidance: z.object({
    eligibility: z.array(z.string().trim().min(1).max(1000)).max(100).optional(),
    requiredDocuments: z.array(z.string().trim().min(1).max(1000)).max(100).optional(),
    steps: z.array(z.string().trim().min(1).max(1000)).max(100).optional()
  }).optional(),
  sourceReferences: z.array(z.object({
    sourceUrl: url,
    sourceHost: z.string().trim().max(253).optional(),
    notificationId: z.string().trim().max(300).optional()
  })).max(20).optional(),
  evidence: z.array(z.object({
    fieldPath: z.string().trim().min(1).max(300),
    sourceUrl: url,
    citation: z.string().trim().max(1000).optional()
  })).max(100).optional()
}).passthrough();

export const adminActionSchema = z.object({
  note: z.string().trim().max(2000).optional()
}).passthrough();
