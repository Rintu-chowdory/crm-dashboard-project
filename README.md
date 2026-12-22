# CRM Pro Dashboard

A dark, single-page CRM built with React 19 + Vite 7. Contacts, deals, pipeline,
campaigns, calendar, messages and reporting, all backed by `localStorage` so the
demo keeps its state between reloads. Deploys to Vercel as a static site plus one
serverless function.

## What's in it

| View | What it does |
| --- | --- |
| **Dashboard** | KPI cards with sparklines, top contacts, sales targets, next meetings |
| **Contacts** | Search, status filter, add / edit / delete, CSV export |
| **Analytics** | Revenue trend, deals by stage, win rate, average deal size |
| **Sales Pipeline** | Hot / Warm / Cold columns, move a deal forward or back, add deals |
| **Calendar** | Meetings grouped by day, schedule new calls/meetings/emails |
| **Campaigns** | Per-campaign sent / opened / replied rates, pause and activate |
| **Reports** | Monthly revenue and pipeline tables, CSV exports |
| **Deals** | Every deal with an inline stage selector |
| **Messages** | Conversation list and a working composer |
| **Xperia AI** | Chat assistant that answers from your live dashboard numbers |

The sidebar switches between these views, the header search filters contacts, and
every button either does something or reports why it cannot.

## Running it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # tsc --noEmit
pnpm build        # → dist/public
pnpm start        # preview the production build
```

## The AI assistant

`api/chat.js` is a Vercel serverless function that proxies Anthropic. The browser
never holds the key: it posts to `/api/chat`, the function adds the key server-side.
Without a key the endpoint answers `501` and the chat panel says the assistant is
not configured instead of failing silently.

```bash
cp .env.example .env      # add ANTHROPIC_API_KEY for local work
```

On Vercel: **Project → Settings → Environment Variables → ANTHROPIC_API_KEY**.

## Deploying

`vercel.json` builds with `pnpm run build`, serves `dist/public`, rewrites client
routes to `index.html` and leaves `/api/*` alone for the function.

```bash
npx vercel --prod
```

## Layout

```
api/chat.js                 Anthropic proxy (serverless)
client/index.html           HTML shell, fonts, meta
client/src/pages/Home.tsx   dashboard shell: nav, header, modals, toasts
client/src/components/
  views.tsx                 the nine views
  ui-kit.tsx                Card, Btn, Badge, Field, Modal, Progress…
  AiChat.tsx                chat panel
client/src/lib/crm.ts       types, seed data, storage, CSV helpers
```

## Data sources

Everything except the AI runs offline: the demo state is seeded in
`client/src/lib/crm.ts` and persisted under `crm-pro.state.v1` in `localStorage`.
"Reset demo data" in the sidebar restores the seed.
