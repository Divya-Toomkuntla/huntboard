import { Router } from 'express';
import mongoose from 'mongoose';
import { AppError, wrap } from '../lib/AppError.js';
import { Application } from '../models/Application.js';
import { requireAuth } from '../middleware/auth.js';
import { STATUSES, buildStats, changeStatus, cleanApplication, isValidDateKey } from '../lib/rules.js';

/**
 *   GET    /api/applications                list mine
 *   GET    /api/applications/stats?today=   counts by status and follow-ups due
 *   POST   /api/applications                add one
 *   PUT    /api/applications/:id            change one
 *   PATCH  /api/applications/:id/status     move to another column
 *   DELETE /api/applications/:id            remove one
 *
 * Every query includes userId, so nobody can read or change another person's data.
 */
const router = Router();
router.use(requireAuth);

/** The browser sends its own "today" (?today=2026-12-08) so India time is used, not the server's. */
function todayFrom(req) {
  const t = req.query.today ?? req.body?.today;
  if (t === undefined) return new Date().toISOString().slice(0, 10);
  if (!isValidDateKey(t)) throw new AppError(400, 'today must look like 2026-12-08');
  return t;
}

function view(doc) {
  return {
    id: doc.id,
    company: doc.company,
    role: doc.role,
    link: doc.link,
    status: doc.status,
    notes: doc.notes,
    appliedDate: doc.appliedDate,
    followUpDate: doc.followUpDate,
  };
}

async function mine(req) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError(404, 'Application not found');
  }
  const doc = await Application.findOne({ _id: req.params.id, userId: req.userId });
  if (!doc) throw new AppError(404, 'Application not found');
  return doc;
}

function checked(body) {
  const { value, errors } = cleanApplication(body);
  if (Object.keys(errors).length) {
    throw new AppError(400, Object.values(errors)[0], errors);
  }
  return value;
}

router.get('/', wrap(async (req, res) => {
  const docs = await Application.find({ userId: req.userId }).sort({ updatedAt: -1 });
  res.json(docs.map(view));
}));

// This route must stay above "/:id", or "stats" would be read as an id
router.get('/stats', wrap(async (req, res) => {
  const docs = await Application.find({ userId: req.userId }).lean();
  res.json(buildStats(docs, todayFrom(req)));
}));

router.post('/', wrap(async (req, res) => {
  const doc = await Application.create({ ...checked(req.body), userId: req.userId });
  res.status(201).json(view(doc));
}));

router.put('/:id', wrap(async (req, res) => {
  const doc = await mine(req);
  doc.set(checked(req.body));
  await doc.save();
  res.json(view(doc));
}));

router.patch('/:id/status', wrap(async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) throw new AppError(400, 'Choose a valid status');
  const doc = await mine(req);
  const next = changeStatus(doc.toObject(), status, todayFrom(req));
  doc.set({ status: next.status, appliedDate: next.appliedDate, followUpDate: next.followUpDate });
  await doc.save();
  res.json(view(doc));
}));

router.delete('/:id', wrap(async (req, res) => {
  const doc = await mine(req);
  await doc.deleteOne();
  res.status(204).end();
}));

export default router;
