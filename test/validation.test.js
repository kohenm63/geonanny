import test from 'node:test';
import assert from 'node:assert/strict';
import { safeParseProfile } from '../src/validation.js';

const base = { displayName: 'Test User', city: 'Tel Aviv', phone: '050-123-4567', about: '', latitude: 32.08, longitude: 34.78, activities: ['Reading'] };

test('accepts a complete parent profile', () => {
  const result = safeParseProfile({ ...base, role: 'parent', children: [{ age: 7, allergies: '', specialNeeds: '' }] });
  assert.equal(result.success, true);
});

test('accepts a nanny with a callable reference', () => {
  const result = safeParseProfile({ ...base, role: 'nanny', educationLevel: 'College', experienceYears: 4, availability: 'Flexible', referrals: [{ name: 'Dana Cohen', phone: '050-999-1212', relationship: 'Previous employer', letter: 'A reliable caregiver who always communicated clearly.' }] });
  assert.equal(result.success, true);
});

test('rejects invalid coordinates and child ages', () => {
  const result = safeParseProfile({ ...base, latitude: 120, role: 'parent', children: [{ age: 25, allergies: '', specialNeeds: '' }] });
  assert.equal(result.success, false);
});

test('requires parents to include at least one child', () => {
  const result = safeParseProfile({ ...base, role: 'parent', children: [] });
  assert.equal(result.success, false);
});

test('rejects nanny references without a real letter', () => {
  const result = safeParseProfile({ ...base, role: 'nanny', educationLevel: 'College', experienceYears: 4, availability: 'Flexible', referrals: [{ name: 'Dana Cohen', phone: '050-999-1212', relationship: 'Previous employer', letter: 'Too short' }] });
  assert.equal(result.success, false);
});

test('rejects unsupported profile roles', () => {
  const result = safeParseProfile({ ...base, role: 'patient' });
  assert.equal(result.success, false);
});
