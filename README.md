# Cakey

Cakey lets you decorate a 3D cake and send it to someone as a gift. Recipients can blow into the microphone or tap to extinguish the candles and open the wish.

## Local development

1. Install with `npm ci`.
2. For share-link tests, copy `.env.example` to `.env.local` and point it at an **isolated development or staging Supabase database**, never production.
3. Apply all migrations in order. `0003_private_gift_links.sql` is required for the current API; there is no fall back to public table access.
4. Start the studio with `npm run dev`. To test gift creation locally, set `CAKEY_LOCAL_FIXTURES=1` solely for an isolated local fixture environment. Each local request goes into the same durable local test bucket.
5. Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.

Use a distinct randomly generated `CAKEY_RATE_KEY` (at least 32 characters) for each environment, and keep it and `SUPABASE_SERVICE_ROLE_KEY` server-only. Configure `SUPABASE_URL` and `NEXT_PUBLIC_SITE_URL` for each deployment. Vercel supplies the trusted ingress IP for the durable quota service; unrecognized hosts fail closed unless they are explicitly in fixture-only development mode. The app does not require an anonymous Supabase key.

## Share links and scheduled reveals

- `POST /api/cakes` publishes a gift and returns an opaque link. Anyone with that full link can see the gift after its scheduled time; it is not identity-based access.
- The share page renders a generic shell. `GET /api/cakes/[id]` returns only the schedule status before the server unlock, then the cake preview without the wish or photo.
- `POST /api/cakes/[id]` delivers the private wish and photo only at or after the server-side reveal time. Candles are a recipient interaction, not an authorization factor. There are no background cron jobs or delivery emails.
- Historical URLs keep working and old database rows remain intact. Existing custom aliases are still potentially guessable. Migration removes direct anonymous table access but cannot make previously shared or indexed URLs secret. Legacy unsupported photo strings stay stored, but are not loaded in recipient browsers.
- New photos use a size-limited locally encoded JPEG. The server validates dimensions and format, decodes and re-encodes JPEGs without metadata, and never fetches an image URL. No browser microphone stream is stored or sent to a server.

## Release gates and rollback

Before applying the migration outside a test database, confirm the project and database, take a verified backup, and rehearse with synthetic fixtures in a staging database. Check existing exact legacy link resolution, anonymous table denial, configured Vercel ingress quotas, both sides of an exact scheduled reveal, and mobile/desktop recipient flows. Set both server-only environment variables before routing production traffic to this release.

Use a roll-forward fix or a pre-verified application rollback that still enforces private recipient reads and reveal gating. Reverting to the previously public application behavior or restoring the old anonymous database grants would reopen the privacy problem; do not silently do so. Pause gift publishing or temporarily put affected gift routes into maintenance if needed to protect recipients.

For an isolated PostgreSQL/WASM rehearsal, install `@electric-sql/pglite` in a temporary directory (not in this app) and run:

```bash
node scripts/test-private-gift-migration.mjs /path/to/node_modules/@electric-sql/pglite/dist/index.js
```
