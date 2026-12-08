import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import applicationRoutes from './routes/applications.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export const app = express();

// Render and similar hosts sit behind a proxy; this makes the rate limiter see the real visitor address
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // No origin = a tool like curl or Postman, which is fine
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    callback(null, false);
  },
}));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'UP' }));

// Slows down password guessing: 30 tries per 15 minutes from one address
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
}));

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

app.use(notFound);
app.use(errorHandler);
