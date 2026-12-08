import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError, wrap } from '../lib/AppError.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function session(user) {
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  return { token, name: user.name, email: user.email };
}

// POST /api/auth/register
router.post('/register', wrap(async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const errors = {};
  if (!name || name.length > 100) errors.name = 'Enter your name (100 characters or less)';
  if (!EMAIL_RE.test(email) || email.length > 150) errors.email = 'Enter a valid email';
  if (password.length < 6 || password.length > 100) errors.password = 'Password must be 6 to 100 characters';
  if (Object.keys(errors).length) {
    throw new AppError(400, Object.values(errors)[0], errors);
  }

  if (await User.exists({ email })) {
    throw new AppError(409, 'This email is already registered.');
  }
  // bcrypt scrambles the password one way, with a random salt
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
}));

// POST /api/auth/login
router.post('/login', wrap(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const user = email ? await User.findOne({ email }) : null;
  // The same message for a wrong email and a wrong password, so nobody can find out which emails exist
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Wrong email or password');
  }
  res.json(session(user));
}));

// GET /api/auth/me   (the front end uses it to check that a saved token still works)
router.get('/me', requireAuth, wrap(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, 'Please log in again.');
  res.json({ name: user.name, email: user.email });
}));

export default router;
