# Working on Rally

Rally is a campus events demo. Start with [README.md](README.md) for setup and the role walkthrough. [ROADMAP.md](ROADMAP.md) lists open work. [PRODUCT.md](PRODUCT.md) describes the target design. [PROTOTYPE-v1.md](PROTOTYPE-v1.md) documents the retired approval workflow.

Read the [decision log](docs/DECISIONS.md) for the reasoning behind the current workflows. The [reference library](docs/README.md) indexes the supporting research and competition documents. Treat these sources as background, especially where earlier proposals differ from the current product.

## Local development

- Use Node.js 24 and `npm ci`. Run `npm run dev` from the repository root. Express serves the API and Vite on one port.
- Use a separate database for rehearsal or browser tests. In PowerShell, set `$env:RALLY_DB = ':memory:'` and `$env:PORT = '4174'` in a fresh terminal before starting the server. The default SQLite file persists the user's demo progress.
- Run `npm test` and `npm run build` after code changes. Add regression tests in `tests/` for changes to permissions, registration, time boundaries and matching. Check affected roles in the browser for UI changes.
- Keep credentials, database files, real student data, build output and dependencies out of Git. Commit the lockfile with dependency changes.

## Code map

| Area | Files |
| --- | --- |
| Navigation, demo accounts, live refresh | `src/main.tsx`, `src/model.ts` |
| Discovery, event pages and registration forms | `src/Microsite.tsx`, `src/editorial.css` |
| Organizer editor, event staff and judging | `src/Studio.tsx`, `shared/site.js`, `server/sites.mjs` |
| Discovery, teams, schedule, passes | `src/Student.tsx`, `src/Workflow.tsx` |
| Event management, review, verification, class lists | `src/Staff.tsx`, `src/Desk.tsx` |
| Illustrations and responsive styles | `src/Art.tsx`, `src/style.css`, `src/hybrid.css` |
| API, actions and role-specific reads | `server/index.mjs`, `server/actions.mjs`, `server/read.mjs` |
| Time conflicts, passes, arrivals and class matching | `server/attendance.mjs` |
| SQLite schema, transactions and fictional fixtures | `server/database.mjs`, `server/seed.mjs` |

## Behaviour to preserve

- Check permissions, available seats and conflicting live commitments on the server within the write transaction. Adjacent sessions may touch. Tentative rounds and asynchronous submissions do not block registration.
- Academic clashes are private student warnings. Keep other commitments out of organizer and teammate responses.
- Only a verified individual arrival creates class evidence. Match the student's dated enrollment to the assigned instructor. Recalculate when a class changes, a session ends early or an arrival is revoked.
- Keep instructor views read-only. Instructors decide attendance outside Rally. Use the shared simulated IST clock for demo actions.
- Keep fictional account switching local. The demo account header is not authentication.
