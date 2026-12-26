import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate.js';
import { alertPreferencesSchema } from './alert-preferences.validation.js';
import { User } from './user.model.js';

export function createAlertPreferencesRouter(UserModel = User) {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req, res) => {
    const user = await UserModel.findById(req.user.id).select('alertPreferences');
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'The user was not found.' } });
    res.json({ data: user.alertPreferences });
  });

  router.put('/me', async (req, res) => {
    const parsed = alertPreferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_REQUEST',
          message: 'One or more alert preferences are invalid.',
          details: z.flattenError(parsed.error).fieldErrors
        }
      });
    }
    const user = await UserModel.findByIdAndUpdate(
      req.user.id,
      { $set: { alertPreferences: parsed.data } },
      { new: true, runValidators: true }
    ).select('alertPreferences');
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'The user was not found.' } });
    res.json({ data: user.alertPreferences });
  });

  return router;
}
