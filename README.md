# GeoNanny

GeoNanny is a flat-design childcare marketplace connecting parents and nannies through role-specific profiles and a privacy-conscious discovery map.

## Included

- Supabase Auth with email magic links and optional Google OAuth
- Supabase PostgreSQL persistence
- Row-Level Security requiring authentication and owner-only profile writes
- Required parent or nanny onboarding after first sign-in
- Parent profiles with child age, allergies, accommodations, and activities
- Nanny profiles with education, experience, availability, callable reference contacts, and reference letters
- Leaflet + OpenStreetMap map with parent and nanny markers
- Neighborhood-only coordinates: the precise device location is offset before storage
- Search, filters, profile details, and click-to-call links

## 1. Create the Supabase project

1. Create a project at `https://supabase.com/dashboard`.
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it once.
3. Open **Project Settings → API** and copy the project URL and publishable/anon key.
4. Copy the environment file and add those values:

```bash
cp .env.example .env
```

The publishable/anon key is designed for browser use. Access control comes from the included Row-Level Security policies. Never put a Supabase service-role key in a Vite variable or browser code.

## 2. Enable authentication

### Google

Google sign-in is hidden unless `VITE_ENABLE_GOOGLE_AUTH=true`. Only enable that flag after the Supabase Google provider is configured.

1. In Google Auth Platform, create a Web OAuth client.
2. In Supabase, open **Authentication → Sign In / Providers → Google** and copy the callback URL shown there.
3. Add that URL to the Google client's Authorized redirect URIs.
4. Add your local and production domains to Authorized JavaScript origins.
5. Paste the Google Client ID and Client Secret into the Supabase Google provider settings and enable it.
6. Set `VITE_ENABLE_GOOGLE_AUTH=true` and restart Vite.

### Email magic links

Email authentication is normally enabled by default. Under **Authentication → URL Configuration**, set the Site URL and add `http://localhost:5173` plus the production domain to Redirect URLs.

## 3. Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Verify and build

```bash
npm run check
npm start
```

`npm start` previews the production build. For deployment, publish `dist/` through any static host and configure the same environment variables there.

## Before a public launch

Add reporting and blocking, admin moderation, rate limiting, background-check and identity-verification workflows, database backups, a data-retention policy, privacy/terms documents, audit logging, and jurisdiction-specific legal review. Child health details and reference phone numbers are sensitive personal data.
