import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}, 'Must be a valid calendar date');

export const listJobsQuery = z.object({
  state: z.enum(['TS', 'AP']).optional(),
  status: z.enum(['active', 'closing', 'closed']).optional(),
  keyword: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  qualification: z.string().trim().max(100).optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  sort: z.enum(['newest', 'deadline']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).refine((query) => !query.from || !query.to || query.from <= query.to, {
  message: '`from` must be on or before `to`',
  path: ['from']
});
