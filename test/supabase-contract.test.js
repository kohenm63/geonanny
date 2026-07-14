import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const schemaPath = new URL('../supabase/schema.sql', import.meta.url);
const apiPath = new URL('../src/api.js', import.meta.url);

test('Supabase schema uses childcare tables, not patient tables', async () => {
  const schema = await readFile(schemaPath, 'utf8');

  assert.match(schema, /create table if not exists public\.parents \(/);
  assert.match(schema, /create table if not exists public\.nannies \(/);
  assert.match(schema, /create table if not exists public\.children \(/);
  assert.match(schema, /create table if not exists public\.referrals \(/);
  assert.doesNotMatch(schema, /create table if not exists public\.patients \(/);
  assert.doesNotMatch(schema, /create table if not exists public\.profiles \(/);
  assert.doesNotMatch(schema, /role text not null check/);
});

test('API reads and writes parent and nanny tables directly', async () => {
  const api = await readFile(apiPath, 'utf8');

  assert.match(api, /from\('parents'\)/);
  assert.match(api, /from\('nannies'\)/);
  assert.match(api, /from\('children'\)/);
  assert.match(api, /from\('referrals'\)/);
  assert.doesNotMatch(api, /from\('patients'\)/);
  assert.doesNotMatch(api, /from\('profiles'\)/);
});
