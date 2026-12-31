# Rally · Campus clubs and events

Rally brings event discovery, team formation and verified arrivals into one campus app. A student can join a club activity, see private class warnings, and use a personal pass at the venue. Instructors see which enrolled students checked in during their classes. They decide attendance separately.

**Local hackathon demo.** Every person, event, course and timetable is fictional. The demo account picker lets anyone switch roles. Use only sample data and keep this instance on localhost.

## Run locally

Install Git, Node.js 24 and npm. On a new computer, clone the repository and start the development server.

```sh
git clone https://github.com/24071a6641Likhit/rally.git
cd rally
npm ci
npm run dev
```

Git transfers the source and seed data. Each computer gets its own database and bookmarks. Before committing on another computer, check your Git author email with `git config user.email`. Use your GitHub no-reply address if you want to keep your personal address private.

For an existing checkout, stop the development server and run the following from the repository root to test and serve the production build.

```sh
npm ci
npm test
npm run build
npm start
```

Open [Rally on localhost](http://127.0.0.1:4173). No API keys or database service are needed. Use `npm run dev` for development with Vite or `npm test` for isolated tests. Stop the server with Ctrl+C before starting another on the same port.

| Setting | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4173` | HTTP and Socket.IO on 127.0.0.1 |
| `RALLY_DB` | `rally-v2.sqlite` | Persistent SQLite file in the working directory. A fresh database seeds the sample campus. |

For a repeatable rehearsal, start a fresh PowerShell session after building and run

```powershell
$env:RALLY_DB = ':memory:'
npm start
```

Restarting that server resets the sample campus. Saved event bookmarks live separately in browser storage. The v2 demo leaves an earlier `rally.sqlite` untouched.

## Four-minute walkthrough

The campus clock starts on **8 January 2027 at 4:20 PM IST** and stays there until a reviewer advances it. Use **Switch demo account** in the header or footer. Separate tabs can follow different roles.

1. **Anika Rao, student.** Open **Cosmic Quest** and join **Stargazers**. Check the private class warnings and copy the personal pass code. The team invite code is different. Registering alone adds nothing to an instructor's list.
2. **Anika Rao.** Open **Sonic Bloom**. The two live events overlap by 150 minutes. Rally blocks the second registration and links back to Cosmic Quest. Submission windows and back-to-back events remain available.
3. **Asha Bose, verifier.** At the **Check-in desk**, select Cosmic Quest and Anika. Enter the pass code or scan the QR with camera permission. Confirm the simulated campus ID check, then select **Confirm arrival**. Only the organizer can record a supervised exception with a reason.
4. **Dr. A. Mehta, instructor.** In **My classes**, inspect the CS 203 lab. Isha already has a seeded arrival. Anika now appears with an estimated 40 minutes of overlap from 4:20 to 5 PM. She stays off the earlier Calculus lecture list. Switch to **Dr. S. Iyer** to see the later Probability quiz.
5. **Ravi Shah, reviewer.** Go to **Academic calendar** and advance the clock to 4:35 PM on the same date. As **Mira Das, organizer**, open Cosmic Quest and use **End this session** for the main session. Check both instructor views again. Anika's lab overlap falls to 15 minutes, and the quiz match disappears from the active list.

A verified arrival establishes a starting time. The app estimates overlap through the scheduled end of the event or duty, shortened by an early end. It cannot prove continuous presence. An organizer can revoke a mistaken arrival with a reason. Instructors have no approval, grading or attendance-writing controls.

## Competition pages and organizer workspace

Every published event has a stable URL such as [Cosmic Quest](http://127.0.0.1:4173/events/cosmic-quest). Copy a link with **Share**. The registration sidebar opens team entry, applications, passes and project submissions. Deadlines and countdowns use the shared demo clock.

1. Switch to **Mira Das** and select **New event**. Give the event a name and save a draft. Reopen it from **Club events**. The editor includes image and PDF uploads, organizer branding, formatted descriptions, registration questions, rounds, awards, scoring, optional tabs and access settings.
2. Select **Preview** to inspect the actual template. **Submit for review** sends the proposal to **Ravi Shah**. Approve it from **Proposals**, then switch to a student to open it from discovery. Private events appear through authorized links and inbox invitations.
3. On a live event, use **Participants** for approvals and CSV export. **Run event** manages shifts, shortlists, session changes and announcements. The Updates tab only shows announcements explicitly addressed to the public. **Access & tabs** enables discussions, participation certificates and event-specific staff assignments.
4. For a submission demo, register Anika on the Pixel Pushers team in **Build Sprint** before advancing the clock. As Ravi, advance to 10:30 AM IST on 9 January. As Anika, submit the team's project and an example repository URL. Switch to **Aditi Sen** to score it. **Mohan Jain** can approve the gallery summary under **Entries & results**. After 6 PM IST, he can release rankings and gallery summaries. Project attachments, review notes and repository links remain private.

The [microsite specification](docs/specifications/competition-microsite-specification.md) describes the wider product. This demo uses free entry, a fixed IST calendar, one shared submission window per event and event-wide judge assignments. It does not process payments or provide custom domains. Demo certificates are verifiable only against the issuing local database. Uploads are stored in SQLite and are intended for fictional demo content only. Use small images and PDFs up to 2 MB each, with about 6 MB combined for event content.

## Other workflows

- **Clubs** propose an event with a title, illustration, description, category, venue, participation mode, dates, times, deadline, capacity, team sizes, rules and contact. Reviewers can publish, request changes or reject proposals.
- **Students** can register individually, start open or private teams, join with a code or accept an invitation. Confirmed in-person and live online commitments block overlaps. Team invitations and tentative rounds do not reserve the student's time.
- **Organizers** manage duties, announcements, additional rounds and shortlists. Moving a session into a conflict prompts a choice. Declining or missing the response deadline for a moved main session releases the seat.
- **Reviewers** can change dated teaching assignments, reschedule classes or cancel meetings. Matching uses enrollment in each dated meeting and recalculates after corrections.

## Implementation and limits

React, TypeScript, Vite, Tailwind CSS, custom CSS and Motion power the UI. The [event template](src/Microsite.tsx) and [organizer workspace](src/Studio.tsx) use a [shared schema](shared/site.js). Express runs on Node.js with Zod request validation and SQLite transactions. [Actions](server/actions.mjs) handle registration and schedule changes. [Competition workflows](server/sites.mjs) manage access, applications, submissions, evaluations and publication. [Attendance](server/attendance.mjs) handles session-specific signed codes, verification and class matching. [Queries](server/read.mjs) build role-specific views.

Socket.IO signals a change and each tab refreshes its own view. Polling provides a fallback. The tests cover competing registrations, invitation conflicts, rescheduling, QR encoding and decoding, supervised entry, duplicate scans, overnight sessions and class corrections.

This build uses a selectable demo identity, a simulated clock and seeded enrollment records. It has no campus sign-in, live timetable integration or academic record writeback. Real use would require verified identities and role assignments, institution-approved data access and retention rules, and a production deployment. The local scripts do not publish the repository or app.

See the [roadmap](ROADMAP.md) for remaining work, the [development guide](AGENTS.md) for code and testing conventions, the [product specification](PRODUCT.md) for the broader design and the [v1 brief](PROTOTYPE-v1.md) for the historical approval workflow.

The [reference library](docs/README.md) contains the original challenge, rulebook, research reports and academic reference. The [decision log](docs/DECISIONS.md) explains how the team selected the current workflows.

## Credits

OpenAI Codex assisted with product design, implementation, SVG illustrations, tests and documentation. The four sample photographic posters were made with OpenAI image generation. The project uses Lucide icons, Inter and IBM Plex Mono via Fontsource, react-markdown, qrcode and jsQR. Dependencies and locked versions are listed in [package.json](package.json) and [package-lock.json](package-lock.json).
