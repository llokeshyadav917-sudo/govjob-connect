import jwt from 'jsonwebtoken';
import { AppError } from '../shared/errors.js';

export function requireAdmin(req, _res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, 'AUTH_CONFIGURATION_ERROR', 'Authentication is not configured.');
  }

  try {
    const payload = jwt.verify(token, secret);
    if (payload.role !== 'admin' || payload.status === 'disabled') {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Administrator access is required.');
    }
    req.admin = {
      id: String(payload.sub || payload.id || ''),
      role: payload.role
    };
    if (!req.admin.id) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Administrator access is required.');
    }
    next();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'INVALID_AUTH', 'The authentication token is invalid or expired.');
  }
}
