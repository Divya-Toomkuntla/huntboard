import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStats, changeStatus, cleanApplication, isFollowUpDue, isValidDateKey } from '../src/lib/rules.js';

test('real and impossible dates', () => {
  assert.equal(isValidDateKey('2026-12-08'), true);
  assert.equal(isValidDateKey('2028-02-29'), true);   // leap year
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('08-12-2026'), false);
  assert.equal(isValidDateKey(null), false);
});

test('a good application is accepted and cleaned', () => {
  const { value, errors } = cleanApplication({ company: '  Icube   World ', role: 'Java Full Stack', link: 'https://example.com/job' });
  assert.deepEqual(errors, {});
  assert.equal(value.company, 'Icube World');
  assert.equal(value.status, 'WISHLIST');   // default
});

test('missing company and role, bad link and status are rejected', () => {
  const { errors } = cleanApplication({ company: ' ', link: 'javascript:alert(1)', status: 'MAYBE' });
  assert.ok(errors.company);
  assert.ok(errors.role);
  assert.ok(errors.link);        // only http and https links are allowed
  assert.ok(errors.status);
});

test('follow-up cannot be before the applied date', () => {
  const { errors } = cleanApplication({ company: 'A', role: 'B', appliedDate: '2026-12-10', followUpDate: '2026-12-08' });
  assert.ok(errors.followUpDate);
  const ok = cleanApplication({ company: 'A', role: 'B', appliedDate: '2026-12-10', followUpDate: '2026-12-10' });
  assert.deepEqual(ok.errors, {});
});

test('moving to APPLIED fills the applied date only when empty', () => {
  const a = changeStatus({ status: 'WISHLIST', appliedDate: null, followUpDate: null }, 'APPLIED', '2026-12-08');
  assert.equal(a.appliedDate, '2026-12-08');
  const b = changeStatus({ status: 'WISHLIST', appliedDate: '2026-12-01' }, 'APPLIED', '2026-12-08');
  assert.equal(b.appliedDate, '2026-12-01');
});

test('moving to OFFER or REJECTED clears the follow-up', () => {
  assert.equal(changeStatus({ status: 'INTERVIEW', followUpDate: '2026-12-09' }, 'OFFER', '2026-12-08').followUpDate, null);
  assert.equal(changeStatus({ status: 'INTERVIEW', followUpDate: '2026-12-09' }, 'REJECTED', '2026-12-08').followUpDate, null);
  assert.equal(changeStatus({ status: 'WISHLIST', followUpDate: '2026-12-09' }, 'INTERVIEW', '2026-12-08').followUpDate, '2026-12-09');
});

test('follow-up is due on the day and after, only while active', () => {
  const today = '2026-12-08';
  assert.equal(isFollowUpDue({ status: 'APPLIED', followUpDate: '2026-12-08' }, today), true);
  assert.equal(isFollowUpDue({ status: 'APPLIED', followUpDate: '2026-12-01' }, today), true);
  assert.equal(isFollowUpDue({ status: 'APPLIED', followUpDate: '2026-12-09' }, today), false);
  assert.equal(isFollowUpDue({ status: 'REJECTED', followUpDate: '2026-12-01' }, today), false);
  assert.equal(isFollowUpDue({ status: 'APPLIED', followUpDate: null }, today), false);
});

test('stats count every status, including zeros', () => {
  const stats = buildStats([
    { status: 'APPLIED', followUpDate: '2026-12-08' },
    { status: 'APPLIED', followUpDate: null },
    { status: 'OFFER', followUpDate: '2026-12-01' },
  ], '2026-12-08');
  assert.deepEqual(stats, {
    total: 3,
    byStatus: { WISHLIST: 0, APPLIED: 2, INTERVIEW: 0, OFFER: 1, REJECTED: 0 },
    followUpsDue: 1,
  });
});
