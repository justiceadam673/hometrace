# HomeTrace

A site for finding verified homes and land, with a dashboard for agents. Built with React, Vite, Tailwind CSS and Motion.

```bash
npm install
npm run dev      # local development
npm run lint
npm run build    # production build in dist/
```

## How it is organised

- `src/pages` holds the public pages, `src/pages/auth` the account pages and `src/pages/agent` the dashboard.
- `src/data` holds the starting listings, plans, FAQs and contact details.
- `src/lib/store.js` is the only place that reads or changes app data.
- `public/brand` holds the line drawings and photos used by the lens and scroll effects.

## Where data is kept

Accounts, listings, saved homes and viewing requests are stored in the visitor's own browser (`localStorage`, with uploads in IndexedDB). They are not shared between devices. To move to a shared database, replace the functions in `src/lib/store.js` with API calls.

`vercel.json` sends every page address to `index.html`, so links such as `/explore` open directly.
