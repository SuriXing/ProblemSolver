# AnonCafe

![AnonCafe](docs/screenshots/anoncafe.png)

An online version of 解忧杂货铺 ("The Miraculous Kiosk of Lost Time") — write
your worry into the box, get an access code, and read the replies when you come
back. No account, no profile; the whole exchange stays anonymous.

**Live:** [anoncafe.life](https://anoncafe.life)

## Features

- **Anonymous sharing** — submit a worry without signing up
- **Access codes** — the only key to your post; come back any time to read replies
- **Email notifications** — a nudge when someone answers (optional, server-side)
- **Five UI languages** — English / 中文 / 日本語 / 한국어 / Español, auto-detected and switchable
- **Responsive** — comfortable on desktop and mobile

## Stack

- React 18 + TypeScript + Vite
- Plain React + the site's own CSS components (no UI framework in the public pages)
- i18next for translations
- Supabase (Postgres + Row Level Security) for data and access-code auth
- A Vercel serverless function for reply notifications (`api/`)
- Vitest for unit tests, Playwright for e2e

## Quickstart

```bash
npm install
npm run dev                  # http://localhost:3000
```

`npm run dev` opens the 3D island by default. Walk to the shop and press E or tap its sign. The only mode switch in the island header is **Classic**. If a draft or rehearsal is in progress, confirm before leaving. The Classic home page links back to the island above the cards.

| URL | What opens |
|---|---|
| `/` | Replaces this history entry with `/island/`, without passing any query or fragment to the island. |
| `/island/` and `/island/#milkbox` | Direct 3D map and writing station, with local practice only. |
| `/#/` and `/#/past-questions` | Classic home and original deep links. Slash-prefixed hashes still belong to the existing HashRouter. |

One Vite process serves both entries. Don’t redirect `/` at the HTTP layer: the server never sees the Classic URL fragment. Serve `dist/island/index.html` for the island directory before the root fallback (as in the Vercel rewrites). With no valid Supabase URL/key pair, Classic opens a clearly labeled preview: the writing and reading cards open fictional island activities. Real posting, lookup, the notebook and admin are unavailable. To use the connected Classic app, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for your own development project in `.env.local` and restart Vite. `npm run test:preview` starts a fresh server with both values explicitly empty, even on a configured machine.

Optional, server-side only (reply emails): set `RESEND_API_KEY` and
`RESEND_FROM_ADDRESS`. `SUPABASE_SERVICE_ROLE_KEY` belongs in `api/**` against
a local env — never in a `VITE_` variable, which would ship it to the browser.

## Midnight Island · local 3D rehearsal

After `npm ci`, run `npm run dev:island` and open http://127.0.0.1:3173/island/.
No Supabase configuration, API tokens, accounts or external model calls are needed for the island. Classic remains at `/#/` with its original setup and data flow. The island is a separate Vite HTML entry, not a route inside the Classic router. Its Three.js scene loads only on entering the map. The production build emits `dist/island/index.html`; use the trailing slash on the local server.

- Click a landmark or walk with WASD / arrow keys and press E. Esc leaves the shop. Touch works by dragging or tapping a destination. If WebGL 2 is unavailable, use the destination list.
- Inside the shop click the tabletop, use its Mentor Table label or press E near a chair. The three examples are local; the optional online Mentor Table link requires confirmation. At the waterfront bench, choose 看海 for the ocean view. The lighthouse and milk box open as live 3D scenes. The milk-box notepad is temporary and separate from the rehearsal. Bottle tags distinguish read-only notes from one simulated reply per visit. The lighthouse previews the inbox; the milk box is a separate research rehearsal (`/island/#milkbox`).
- The island uses fictional, prewritten materials. Drafts and ratings live in memory. Only an explicit download creates a local `SIMULATION_ONLY` CSV; it excludes the comment. Do not use this for real submissions or participant data. The shell and island support English, Simplified Chinese, Japanese, Korean and Spanish; study stimuli remain in English.
- `src/island/` contains the scene, original AI-assisted illustrations, synthesized audio, prompts and interaction code. This shortcut uses loopback; use the printed URL if port 3173 was already in use. To run the island tests with system Chrome: `BROWSER=none PLAYWRIGHT_CHANNEL=chrome npx playwright test e2e/island.spec.ts e2e/island-language.spec.ts`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on :3000, defaulting to 3D |
| `npm run build` | Type-check + production build |
| `npm run type-check` | `tsc` for app + api |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit suite |
| `npm run test:e2e` | Playwright e2e (needs `npx playwright install chromium`) |

## Layout

- `src/components` — screens, forms and shared UI
- `src/context` — session context
- `src/lib` — helpers (storage, i18n, Supabase client)
- `api/` — Vercel serverless functions
- `supabase/migrations` — database schema
- `e2e/` — Playwright specs
- `docs/` — setup and ops notes (see `docs/HISTORY.md` for a note about the commit history)

## What it is

The worry box comes from Keigo Higashino's novel *The Miraculous Kiosk of Lost
Time* (东野圭吾《解忧杂货店》): people write their worries and slip them through
the shop's mail slot, and a reply comes back. The app keeps the part that
matters — writing it down helps, and a stranger who cares can write back.
