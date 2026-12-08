import mongoose from 'mongoose';
import { STATUSES } from '../lib/rules.js';

const applicationSchema = new mongoose.Schema({
  // Every application belongs to one user. Every query filters on this.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, maxlength: 100 },
  role: { type: String, required: true, maxlength: 100 },
  link: { type: String, default: '', maxlength: 500 },
  status: { type: String, enum: STATUSES, default: 'WISHLIST' },
  notes: { type: String, default: '', maxlength: 1000 },
  appliedDate: { type: String, default: null },
  followUpDate: { type: String, default: null },
}, { timestamps: true });

export const Application = mongoose.model('Application', applicationSchema);
