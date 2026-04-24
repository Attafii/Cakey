# Cakey

Cakey is a glassmorphic 3D gift experience for the attafii.dev ecosystem. It lets a sender customize a birthday cake in a Next.js 14 studio, store the config in Supabase, and share a unique URL that only reveals the message after the recipient blows out the candles in the 3D scene.

## Stack

- Next.js 14 App Router
- React Three Fiber and @react-three/drei
- Zustand for shared UI and scene state
- Tailwind CSS for the glassmorphic interface
- Framer Motion for UI and wish-card animation
- Supabase for storing and loading cake configs

## Routes

- `/` is the cake studio.
- `/:id` loads a shared wish experience.
- `/api/cakes` creates a new cake config.
- `/api/cakes/[id]` retrieves a stored cake config.

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and set the Supabase values.

3. Create the Supabase table by running `supabase/migrations/0001_create_cake_configs.sql` and `supabase/migrations/0002_add_slug_and_schedule.sql`.

4. Start the app.

```bash
npm run dev
```

## Environment Variables

- `SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`  
	`SUPABASE_URL` is preferred for server-side code; `NEXT_PUBLIC_SUPABASE_URL` remains supported for compatibility.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SITE_URL`

Add the same values in Vercel project settings under Environment Variables before deploying the share-link API.

## What’s Implemented

- Procedural layered cake geometry with customizable frosting color and a more realistic dripping icing shape.
- Editable cake-body and frosting colors with palette and custom color picker support.
- Cake-top name and subtitle fields that render as a floating topper above the cake.
- Scheduled delivery with a live countdown on the share page and a cron-backed release processor for due wishes.
- Custom share slugs with canonical redirects, so links like `/happy-birthday-aya` stay readable and stable.
- Real-time microphone blow detection that extinguishes candles.
- Confetti burst and Framer Motion wish-card reveal after the blow-out threshold is hit.
- Glassmorphic control panels with 32px radii and blur-heavy styling.
- Orbit, zoom, and pan controls so users can inspect the entire cake in the editor.
- Supabase-backed JSON storage and unique shareable URLs.

## Notes

- The share URL is generated as `/${slug}`. If the live database is still on the legacy schema without `cake_configs.slug`, the API falls back to `/${id}` until the migration is applied.
- The microphone experience requires a user gesture to start, which is why the shared page has an explicit enable button.
