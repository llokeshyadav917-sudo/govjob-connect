import jwt from 'jsonwebtoken';
import { AppError } from '../shared/errors.js';

export function authenticate(req, _res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'govjob-connect',
      audience: 'govjob-connect-web'
    });
    req.user = { id: String(payload.sub), role: payload.role, status: payload.status };
    if (req.user.status === 'disabled') {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'This account is disabled.');
    }
    next();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'INVALID_AUTH', 'The authentication token is invalid or expired.');
  }
}
