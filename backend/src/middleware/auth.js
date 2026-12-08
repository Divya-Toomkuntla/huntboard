import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../lib/AppError.js';

/** Reads "Authorization: Bearer <token>" and sets req.userId, or answers 401. */
export function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Please log in.'));
  }
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret);
    req.userId = payload.sub;
    next();
  } catch {
    next(new AppError(401, 'Your login has expired. Please log in again.'));
  }
}
