import mongoose from 'mongoose';
import { AppError } from '../lib/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(404, 'Not found'));
}

/** Every error ends here and leaves as JSON: { message, errors? } */
export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, errors: err.details });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: 'Please check the form and try again.' });
  }
  if (err && err.code === 11000) {
    return res.status(409).json({ message: 'This email is already registered.' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request was not valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
