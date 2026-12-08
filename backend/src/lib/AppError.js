/** An error with an HTTP status, for example new AppError(404, 'Application not found'). */
export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Lets async route functions throw errors without try/catch in every route. */
export const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
