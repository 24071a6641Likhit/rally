# Rally

> **Design update.** The [current product specification](PRODUCT.md) defines a read-only instructor dashboard triggered by verified check-in. The implementation and walkthrough below still describe the [earlier prototype](PROTOTYPE-v1.md). The new workflow has not yet been implemented.

## What the existing prototype does

A club can fill a registration form and still have no reliable answer to a student’s question. “I’m on duty during my lab and quiz. Who approved the time, and what do I need to do afterwards?”

Rally follows an event from the public listing through team formation, a timed roster, permission review and a separate decision for each affected class. A club can verify that a student took part. Only the assigned instructor can issue the course outcome.

**This is a local demo with fictional people and courses.** The approval path is a proposed campus workflow. It does not establish IIT Hyderabad policy, authenticate real identities or update an academic system. Never use real student data here.

## Run locally

Use Node.js 24 LTS and npm. The application was tested with Node 24.22.1. In this directory run

```sh
npm ci
npm run build
npm start
```

Open [Rally](http://127.0.0.1:4173). For client hot reload, use `npm run dev` instead of the build and start commands. Restart the development server after changing server code. Use `npm test` to run the automated checks. No account, secret, database service or API key is needed.

The first run creates `rally.sqlite`. The server reads `PORT` and `RALLY_DB` from the environment. To rehearse from a clean state without overwriting any saved demo, start a separate in-memory copy using PowerShell.

```powershell
$env:PORT = "4174"
$env:RALLY_DB = ":memory:"
npm start
```

Open [the rehearsal copy](http://127.0.0.1:4174). Changes to that copy last until its process exits. Bookmarks are local to each browser and demo account. To return to the original settings use a new shell.

## A four-minute walkthrough

The top-right avatar switches demo accounts. You can keep the student view open in one tab and switch staff roles in another. Each tab stores its own account. Visible tabs refresh every eight seconds and when you return to them.

1. **Student, Anika Rao.** Open Cosmic Quest. The event runs from 4 PM to 8:30 PM. The lab starts at 3 PM, so the overlap begins at 4 PM. The quiz sits entirely inside the duty window. Join Stargazers, enter a short explanation and request permission for both sessions.
2. **Reviewer, Ravi Shah.** Approve the lab, or approve just 4:30–5 PM with a reason. Reject the quiz request with a note that the student should sit the quiz. Show how the two decisions reach Anika separately.
3. **Organizer, Mira Das, Astronomy Club.** Open Cosmic Quest. Observe permission states without the student’s class schedule. Select **End event and verify participation**, confirm, then mark Anika present. This manually advances the simulation. It closes registrations permanently for this copy.
4. **Instructor, Dr. A. Mehta.** Only the approved lab reaches this inbox. Choose **Make-up session** and enter a time. The record update stays pending until the instructor separately confirms it. The confirmation is a local acknowledgement of an external step.
5. **Student, Anika Rao.** Open **My events** and select Cosmic Quest. Inspect both decisions and the history. Request a correction if the proposed make-up time clashes. The instructor can resolve it with a revised decision.

Other examples to try before ending the event

- Mira can assign a shorter duty or submit a bulk request for opted-in members. Isha Patel is a volunteer who has already opted in. A new or changed assignment requires fresh delegation.
- Anika can join Build Sprint. Her tutorial ends exactly when the event begins, so it does not require a request.
- Start a private team, switch to a second student and enter the code. No student occupies two places in the same event. A captain who leaves transfers leadership to the earliest remaining member.
- A club can propose a new event. The reviewer can send it back with changes. The listing becomes visible after approval. The demo uses a review gate for all new proposals.

## Implementation

| Area | Choice and reason |
| --- | --- |
| UI | React, TypeScript and Vite. The same responsive web app handles mobile sign-up and desktop review. |
| Service | Express 5 on Node.js. The service owns permissions, roster changes, capacity checks, transitions and notifications. Zod validates incoming actions. |
| Persistence | Node's built-in SQLite driver with foreign keys, WAL and immediate write transactions. A single application process can serve an entire demo from a persistent local disk. |
| Views | `GET /api/state` returns a role-specific snapshot. `POST /api/action` accepts a validated action and returns an updated snapshot. The demo account header is deliberately selectable. It provides no identity security. |
| Testing | Node's test runner uses isolated SQLite databases. An HTTP test sends competing registrations for the last place and expects one success and one conflict response. |

See the [historical prototype brief](PROTOTYPE-v1.md) for the original screens and rules. Source for the rules lives in [actions](server/actions.mjs), [queries](server/read.mjs) and [schema](server/database.mjs).

## Submission and deployment gaps

This prototype binds to loopback. Do not expose the demo account header to real users. For a public judge demo, isolate fictional data in a per-visitor sandbox, limit writes, deploy the built client and API together on a host with persistent storage, and smoke-test the public URL on a separate phone. For real campus use, replace account selection with authenticated sessions and verified role assignments. Check approval rules with the participating institution before rollout.

An actual submission still needs a public source repository with genuine development history, a working judge-accessible deployment and a demo video. No publication is performed by the local scripts.

## Credits and AI disclosure

OpenAI Codex assisted with product design, implementation, original SVG covers, tests and documentation. Anyone presenting this code should review the data model and be ready to explain the decisions, limitations and tests.

The project uses [React](https://react.dev/), [Vite](https://vite.dev/), [TypeScript](https://www.typescriptlang.org/), [Express](https://expressjs.com/), [Zod](https://zod.dev/), [Node.js](https://nodejs.org/), [SQLite](https://sqlite.org/), [Lucide](https://lucide.dev/), [DM Sans](https://fontsource.org/fonts/dm-sans) and [Space Grotesk](https://fontsource.org/fonts/space-grotesk) through Fontsource, plus [Prettier](https://prettier.io/) for formatting. Exact dependencies and versions are in the package manifest and lockfile.
