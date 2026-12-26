import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function createAccessToken(user, secret) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, status: user.status },
    secret,
    { expiresIn: '15m', issuer: 'govjob-connect', audience: 'govjob-connect-web' }
  );
}

export function createRefreshToken() {
  return randomBytes(48).toString('base64url');
}

export function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
