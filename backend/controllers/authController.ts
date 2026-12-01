import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import {
  AuthRequest,
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { createUser, findUserByEmail, updateUserById } from '../utils/dataStore.js';
import { asCleanString, isValidEmail } from '../utils/validation.js';

function sanitizeUser(user: { id: string; name: string; email: string; createdAt: string }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 80);
  const email = asCleanString(req.body?.email, 160)?.toLowerCase() || null;
  const password = typeof req.body?.password === 'string' ? req.body.password : null;

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }
  if (!email || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (!password || password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await createUser({ name, email, passwordHash });
  const token = signAuthToken(user);
  setAuthCookie(req, res, token);

  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const email = asCleanString(req.body?.email, 160)?.toLowerCase() || null;
  const password = typeof req.body?.password === 'string' ? req.body.password : null;

  if (!email || !isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = await findUserByEmail(email);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken(user);
  setAuthCookie(req, res, token);

  res.json({
    token,
    user: sanitizeUser(user),
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  clearAuthCookie(req, res);
  res.json({ message: 'Signed out successfully.' });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  res.json({ user: sanitizeUser(req.user) });
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const name = asCleanString(req.body?.name, 80);
  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }

  const updated = await updateUserById(req.user.id, { name });
  if (!updated) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  res.json({ user: sanitizeUser(updated) });
}

export async function changePassword(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Current password and new password are required.' });
    return;
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    return;
  }

  const validCurrent = await bcrypt.compare(currentPassword, req.user.passwordHash);
  if (!validCurrent) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await updateUserById(req.user.id, { passwordHash });

  res.json({ message: 'Password updated successfully.' });
}
