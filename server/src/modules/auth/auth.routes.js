import { Router } from 'express';
import { z } from 'zod';
import cookieParser from 'cookie-parser';
import { authenticate } from '../../middleware/authenticate.js';
import { createAuthRateLimiter } from '../../middleware/rate-limit.js';
import { User } from '../users/user.model.js';
import { RefreshSession } from '../users/refresh-session.model.js';
import {
  createAccessToken,
  createRefreshToken,
  hashPassword,
  hashRefreshToken,
  verifyPassword
} from './auth.service.js';
import { loginSchema, profileSchema, registerSchema } from './auth.validation.js';

const refreshCookieName = 'gjc_refresh';

function sendValidation(res, parsed) {
  return res.status(400).json({
    error: {
      code: 'INVALID_REQUEST',
      message: 'One or more fields are invalid.',
      details: z.flattenError(parsed.error).fieldErrors
    }
  });
}

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

async function issueTokens(res, user, SessionModel) {
  const refreshToken = createRefreshToken();
  await SessionModel.create({
    userId: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  res.cookie(refreshCookieName, refreshToken, refreshCookieOptions());
  return {
    accessToken: createAccessToken(user, process.env.JWT_SECRET),
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
}

export function createAuthRouter(UserModel = User, SessionModel = RefreshSession) {
  const router = Router();
  router.use(cookieParser());
  const authLimiter = createAuthRateLimiter();
  router.post('/register', authLimiter, async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const existing = await UserModel.findOne({ email: parsed.data.email }).select('_id');
    if (existing) {
      return res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'An account already uses that email.' } });
    }
    const user = await UserModel.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      role: 'user'
    });
    res.status(201).json({ data: await issueTokens(res, user, SessionModel) });
  });

  router.post('/login', authLimiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const user = await UserModel.findOne({ email: parsed.data.email }).select('+passwordHash');
    const valid = user && await verifyPassword(parsed.data.password, user.passwordHash);
    if (!user || !valid || user.status === 'disabled') {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
    }
    res.json({ data: await issueTokens(res, user, SessionModel) });
  });

  router.post('/refresh', async (req, res) => {
    const token = req.cookies?.[refreshCookieName];
    if (!token) return res.status(401).json({ error: { code: 'AUTH_REQUIRED', message: 'Authentication is required.' } });
    const session = await SessionModel.findOne({
      tokenHash: hashRefreshToken(token),
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() }
    });
    if (!session) return res.status(401).json({ error: { code: 'INVALID_REFRESH', message: 'The refresh session is invalid.' } });
    const user = await UserModel.findById(session.userId);
    if (!user || user.status === 'disabled') {
      session.revokedAt = new Date();
      await session.save();
      return res.status(401).json({ error: { code: 'INVALID_REFRESH', message: 'The refresh session is invalid.' } });
    }
    session.revokedAt = new Date();
    await session.save();
    res.json({ data: await issueTokens(res, user, SessionModel) });
  });

  router.post('/logout', async (req, res) => {
    const token = req.cookies?.[refreshCookieName];
    if (token) {
      await SessionModel.updateOne(
        { tokenHash: hashRefreshToken(token), revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } }
      );
    }
    res.clearCookie(refreshCookieName, refreshCookieOptions());
    res.status(204).end();
  });

  router.get('/me', authenticate, async (req, res) => {
    const user = await UserModel.findById(req.user.id);
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'The user was not found.' } });
    res.json({ data: { id: String(user._id), name: user.name, email: user.email, role: user.role } });
  });

  router.patch('/me', authenticate, async (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const user = await UserModel.findByIdAndUpdate(req.user.id, parsed.data, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'The user was not found.' } });
    res.json({ data: { id: String(user._id), name: user.name, email: user.email, role: user.role } });
  });

  return router;
}
