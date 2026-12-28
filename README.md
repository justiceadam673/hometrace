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
- `src/lib/store.js` is the only place in the app that talks to the server.
- `server` holds the server code, and `api` exposes it to Vercel. `server/ops.js` lists every action and who may do it.
- `public/brand` holds the line drawings and photos used by the lens and scroll effects.

## Server and database

Set these before running or deploying:

| Variable | What it is |
| --- | --- |
| `MONGODB_URI` | Connection string for the MongoDB cluster (required). `MONGODB_URL` also works |
| `MONGODB_DB` | Database name, `hometrace` if left out |

`MONGODB_URI=... npm run dev` serves the same API locally. On first start the server creates its indexes and adds the six starting listings.

- **Review:** a listing stays hidden until someone on the team verifies it. A user is on the team when their `users` record has `role: "team"`, which can only be set in the database.
- **Photos** are shrunk in the browser and kept in the `media` collection. The total is capped at 40 MB in `server/ops.js`, because the cluster is small and shared with other projects.
- **Passwords** are stored as salted scrypt hashes. There is no email service, so the team makes one-time reset links on the Review page.
- **Saved homes** stay in the visitor's browser.

`vercel.json` sends every page address to `index.html`, so links such as `/explore` open directly.
