import { z } from 'zod';
import { User } from '../users/user.model.js';
import { hashPassword } from './auth.service.js';

const bootstrapEmailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());

export function normalizeBootstrapEmail(email) {
  return bootstrapEmailSchema.parse(email);
}

export function validateBootstrapPassword(password) {
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    throw new Error('The admin password must contain between 10 and 128 characters.');
  }
}

export async function createFirstAdmin({
  email,
  password,
  UserModel = User,
  passwordHasher = hashPassword
}) {
  const normalizedEmail = normalizeBootstrapEmail(email);
  validateBootstrapPassword(password);

  const existingAdmin = await UserModel.findOne({ role: 'admin' }).select('_id').lean();
  if (existingAdmin) {
    throw new Error('An administrator account already exists.');
  }

  const existingUser = await UserModel.findOne({ email: normalizedEmail }).select('_id').lean();
  if (existingUser) {
    throw new Error('An account already uses that email.');
  }

  const passwordHash = await passwordHasher(password);
  try {
    const admin = await UserModel.create({
      name: 'Administrator',
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
      status: 'active'
    });
    return {
      id: String(admin._id),
      email: admin.email,
      role: admin.role
    };
  } catch (error) {
    if (error?.code === 11000) {
      throw new Error('An administrator account already exists.');
    }
    throw error;
  }
}
