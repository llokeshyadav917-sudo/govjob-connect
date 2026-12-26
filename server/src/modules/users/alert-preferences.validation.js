import { z } from 'zod';

export const alertPreferencesSchema = z.object({
  newJobs: z.boolean(),
  deadlines: z.boolean(),
  states: z.array(z.enum(['TS', 'AP'])).max(2)
}).strict();
