import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const loginPath = new URL('../src/components/Login.jsx', import.meta.url);
const supabasePath = new URL('../src/supabase.js', import.meta.url);
const envExamplePath = new URL('../.env.example', import.meta.url);

test('Google sign-in is hidden unless explicitly enabled', async () => {
  const [login, supabaseConfig, envExample] = await Promise.all([
    readFile(loginPath, 'utf8'),
    readFile(supabasePath, 'utf8'),
    readFile(envExamplePath, 'utf8')
  ]);

  assert.match(supabaseConfig, /VITE_ENABLE_GOOGLE_AUTH === 'true'/);
  assert.match(envExample, /VITE_ENABLE_GOOGLE_AUTH=false/);
  assert.match(login, /googleAuthEnabled &&/);
  assert.match(login, /Continue with Google/);
});
