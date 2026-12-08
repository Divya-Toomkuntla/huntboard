/**
 * The HuntBoard rules, written as plain functions with no Express or database,
 * so they are easy to read and to test.
 *
 * Dates are kept as text like "2026-12-08", so time zones can never shift a day.
 */

export const STATUSES = ['WISHLIST', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED'];

/** Statuses where a follow-up still makes sense. */
const ACTIVE = new Set(['WISHLIST', 'APPLIED', 'INTERVIEW']);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-02-30" is not a real day, so a format check alone is not enough. */
export function isValidDateKey(text) {
  if (typeof text !== 'string' || !DATE_RE.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function isHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function clean(text) {
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
}

/**
 * Checks what the user sent for one application.
 * Returns { value, errors }. When errors is not empty, nothing should be saved.
 */
export function cleanApplication(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = {};

  const company = clean(input.company);
  if (!company) errors.company = 'Company is required';
  else if (company.length > 100) errors.company = 'Company must be 100 characters or less';

  const role = clean(input.role);
  if (!role) errors.role = 'Role is required';
  else if (role.length > 100) errors.role = 'Role must be 100 characters or less';

  const link = clean(input.link);
  if (link && (link.length > 500 || !isHttpUrl(link))) errors.link = 'Enter a full link that starts with http:// or https://';

  const status = input.status === undefined || input.status === '' ? 'WISHLIST' : input.status;
  if (!STATUSES.includes(status)) errors.status = 'Choose a valid status';

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 1000) errors.notes = 'Notes must be 1000 characters or less';

  const appliedDate = input.appliedDate ? input.appliedDate : null;
  if (appliedDate && !isValidDateKey(appliedDate)) errors.appliedDate = 'Enter a valid applied date';

  const followUpDate = input.followUpDate ? input.followUpDate : null;
  if (followUpDate && !isValidDateKey(followUpDate)) errors.followUpDate = 'Enter a valid follow-up date';

  // The follow-up cannot come before the day you applied
  if (!errors.appliedDate && !errors.followUpDate && appliedDate && followUpDate && followUpDate < appliedDate) {
    errors.followUpDate = 'The follow-up date cannot be before the applied date';
  }

  return {
    value: { company, role, link, status, notes, appliedDate, followUpDate },
    errors,
  };
}

/**
 * What changes when an application moves to a new status:
 *  - moving to APPLIED fills in the applied date (today) if it was empty
 *  - moving to OFFER or REJECTED clears the follow-up, because nothing is left to chase
 */
export function changeStatus(application, newStatus, today) {
  const next = { ...application, status: newStatus };
  if (newStatus === 'APPLIED' && !next.appliedDate) {
    next.appliedDate = today;
  }
  if (!ACTIVE.has(newStatus)) {
    next.followUpDate = null;
  }
  return next;
}

/** True when a follow-up date has arrived (today or earlier) and the application is still active. */
export function isFollowUpDue(application, today) {
  return ACTIVE.has(application.status) && !!application.followUpDate && application.followUpDate <= today;
}

/** The numbers shown at the top of the board. */
export function buildStats(applications, today) {
  const byStatus = Object.fromEntries(STATUSES.map(s => [s, 0]));
  let followUpsDue = 0;
  for (const app of applications) {
    if (app.status in byStatus) byStatus[app.status] += 1;
    if (isFollowUpDue(app, today)) followUpsDue += 1;
  }
  return { total: applications.length, byStatus, followUpsDue };
}
