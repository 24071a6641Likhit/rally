# Rally · Campus clubs and events

For the Render and Supabase demo, see [Hosted Rally pilot](docs/hosted-pilot.md). Students can create accounts with a username and password. Changes persist across deployments.

Rally brings event discovery, team formation and verified arrivals into one campus app. A student can join a club activity, view their schedule, and use a personal pass at the venue. Instructors see which enrolled students checked in during their classes. They decide attendance separately.

Sign in with your own account. Each browser tab has its own revocable session. All accounts on this server share a database. Use a separate database for fictional campus exercises.

## Try the local email inbox

With Node 24 and dependencies installed (`npm ci`), run `npm run demo:mail`. Open [Rally Mail](http://127.0.0.1:4174/mail) and [the sample campus](http://127.0.0.1:4174/) in separate tabs. If you set `PORT`, use the address printed at startup.

- Open **Demo logins** for the temporary password. Use the recipient’s address when following an invitation or venue alert. Opening an email leaves acknowledgment and registration to the recipient in Rally.
- Choose **Send reset code** to test delivery. In Rally, use **Forgot password?**, enter the recipient’s address, then choose **I already have a code**. A reset replaces the demo password for that account.
- To try sign-up, use **Create account** with a fictional address such as `new.student@campus.example`. Follow **local inbox** to get the eight-digit code. The mailbox also supports recipient filtering, plain text and original multipart email downloads.

The mail demo uses a separate, in-memory sample campus. All recipients, messages and sample logins are visible to anyone who can reach the local demo. Use fictional information only. Do not expose or forward this port. The most recent 200 emails are kept until restart. The demo refuses SMTP or a hosted origin and ignores `RALLY_DB`. Ordinary development still uses the local files described below. Configured production mail uses the same HTML and text templates.

## Optional judging

Judging is off by default in both development and production. Set `RALLY_JUDGING=1` in the server environment and restart Rally to restore judge access, scorecards, results and leaderboards. Unset it and restart to hide them again. Existing assignments, published results and scores stay in the database. Previously scored entries remain locked. Event descriptions, rules and other authored text are unchanged.

With judging off, organizers can still accept projects and publish approved summaries under **Entries**. Publishing the gallery locks event settings and the gallery. The organizer can still update the public introduction while the event is live. Gallery publication never releases scores, even after judging is restored.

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

Open [Rally on localhost](http://127.0.0.1:4173). Use the exact configured origin. Choose **Create account**, request a code and enter your profile. Local development without SMTP delivers sign-up and reset codes to `~/.rally-local/inbox.txt` on the server machine. This local mailbox is only for development and provides no proof of email ownership. Keep it private. Phone numbers are self-reported.

All new accounts start as Student accounts after email verification. An administrator manages campus roles such as instructor and judge under **Account access**. Club memberships and event assignments grant organizer and verifier access separately. Existing legacy organizer and verifier accounts can keep their current campus role or switch to a current campus role. Student academic details are optional at sign-up. The deployment operator grants the first administrator role to a registered email with `npm run accounts -- admin user@example.org` using the same database. Sign in again after a campus role change. **Settings → Profile** edits the profile, switches accounts or signs out of this tab. A password reset revokes all sessions for that account.

### Team requests

Create a team in registration. In **My registration**, captains can search by name and invite students who completed code-based signup. Check the short Rally ID in **Settings → Profile** to distinguish identical names. On the simulated campus, local sample students with provisioned logins are also eligible. Production requires verified signup.

**Settings → Requests** lists received and sent invitations while registration is open. Recipients can review conflicts, complete required applications, accept or decline. Captains can withdraw pending invitations. Accepting claims a place and removes competing invitations for the event. Notifications are delivered in Rally. Use separate signed-in tabs to test both sides.

Captains can also choose **Invite by email** in **My registration**. The link expires after 24 hours or when registration closes, whichever comes first. Recipients sign in or create a verified account with the invited address, open the link in **Requests**, then review and accept the team invitation. For a restricted event, the account needs access from the organizer first. Captains can withdraw email invitations in **Requests**. In development, the emails go to `~/.rally-local/team-invitations.txt`.

Use `npm run dev` for development with Vite or `npm test` for isolated tests. Stop the server with Ctrl+C before starting another on the same port.

| Setting | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4173` | HTTP and Socket.IO on 127.0.0.1 |
| `RALLY_DB` | `rally-v2.sqlite` | Persistent SQLite file in the working directory. New databases start empty with current IST. Existing sample databases retain their simulated calendar. |

## Local sample campus

For a persistent sample campus, set these values before the first start in PowerShell. Use a new SQLite filename to keep the current database intact.

```powershell
$env:RALLY_DB = 'sample-campus.sqlite'
$env:RALLY_FIXTURES = '1'
npm start
```

After initialization, stop the server and run `npm run accounts -- fixtures` in the same shell. Start Rally again. The command writes unique sample logins to a private file under `~/.rally-local/` and prints the path. Keep the file outside source control. Running it again skips existing accounts. The following walkthrough uses this optional sample campus.

## Running the built app

Use one Node process behind a trusted HTTPS reverse proxy on loopback. Forward WebSocket upgrades, replace forwarded client address headers and set `NODE_ENV=production`, `RALLY_ORIGIN` to the exact HTTPS origin, `RALLY_DB` to a dedicated persistent database, `RALLY_SMTP_URL` and `RALLY_MAIL_FROM` through deployment secrets. Back up the database before migration. Run `npm ci`, `npm test`, `npm run build` and `npm start`. Production startup rejects a simulated campus or missing mail configuration. Validate SMTP delivery, backup restoration and access policies before inviting users.

## Four-minute walkthrough

The campus clock starts on **8 January 2027 at 4:20 PM IST** and stays there until the sample administrator advances it. Sign in to each role in a separate browser tab.

1. **Anika Rao, student.** Open **Cosmic Quest** and join **Stargazers**. Copy the personal pass code. The team invite code is different. Registering alone adds nothing to an instructor's list.
2. **Anika Rao.** Open **Sonic Bloom**. The two live events overlap by 150 minutes. Rally blocks the second registration and links back to Cosmic Quest. Submission windows and back-to-back events remain available.
3. **Asha Bose, verifier.** At the **Check-in desk**, select Cosmic Quest and Anika. Enter the pass code or scan the QR with camera permission. Confirm the simulated campus ID check, then select **Confirm arrival**. Only the organizer can record a supervised exception with a reason.
4. **Dr. A. Mehta, instructor.** In **My classes**, inspect the CS 203 lab. Isha already has a seeded arrival. Anika now appears in the name and roll-number roster and stays off the earlier Calculus list. Sign in as **Dr. S. Iyer** in another tab and select the later Probability quiz to see Anika listed there too.
5. **Rally Admin.** In **Demo clock**, advance to 4:35 PM on the same date. As **Mira Das**, open Cosmic Quest and use **End this session** for the main session. Recheck both instructor rosters. Anika stays on the CS 203 list and disappears from the Probability quiz list.

A verified arrival establishes a starting time. The app estimates overlap through the scheduled end of the event or duty, shortened by an early end. It cannot prove continuous presence. An organizer can revoke a mistaken arrival with a reason. Instructors have no approval, grading or attendance-writing controls.

## Competition pages and organizer workspace

Every published event has a stable URL such as [Cosmic Quest](http://127.0.0.1:4173/events/cosmic-quest). Copy a link with **Share**. The registration sidebar opens team entry, applications, passes and project submissions. Deadlines and countdowns use the shared demo clock.

1. Sign in as **Mira Das** in another tab and select **New event**. Give the event a name and save a draft. Reopen it from **Club events**. The editor includes image and PDF uploads, organizer branding, formatted descriptions, registration questions, rounds, awards, optional tabs and access settings.
2. Fill in **Edit page** and **Schedule & registration**. Use **Add section** for submissions, prizes and other optional content. **Review and publish** opens the student preview and links to fields that need attention. Sign in as a student in another tab to find the event. Private events appear through authorized links and inbox invitations.
3. On a live event, use **Participants** for application decisions and CSV export. **Run event** manages shifts, shortlists and session changes. Use **Announcements** for urgent messages and delivery reports, **Access & tabs** for optional page features, and **Moderation** to reply to questions and manage discussion posts.
4. For a submission demo, register Anika on the Pixel Pushers team in **Build Sprint** before advancing the clock. As **Rally Admin**, advance to 10:30 AM IST on 9 January in **Demo clock**. As Anika, submit the team's project and an example repository URL. As **Mohan Jain**, approve the gallery summary under **Entries**. After Rally Admin advances past 6 PM IST, Mohan can publish the gallery. Project attachments and repository links remain private.

The [microsite specification](docs/specifications/competition-microsite-specification.md) describes the wider product. This demo uses free entry, a fixed IST calendar, one shared submission window per event and optional event-wide judge assignments. It does not process payments or provide custom domains. Demo certificates are verifiable only against the issuing local database. Uploads are stored in SQLite and are intended for fictional demo content only. Use small images and PDFs up to 2 MB each, with about 6 MB combined for event content.

### Club workspaces

Campus administrators create a club and appoint its first lead under **Campus clubs**. The lead searches for existing Rally accounts by name or exact email under **Members**, then uses **Event access** in an event to assign organizers and verifiers. Leads can manage all of their club's events. Organizers can manage the events they are assigned, and verifiers see the assigned sessions in **Check-in desk**. Appoint another lead before removing the last one.

Use **Workspace** to switch between clubs and **Personal**. A Student with a club assignment keeps their personal student schedule and registrations. Club leads can post in-app announcements for club members and set default contact, branding, and reusable event copy. Each workspace's reports show the events the account can manage.

When starting a new event, pick a club template or use **Start from a previous event**. Rally asks before either action replaces a saved draft. Club leads can save the structure of a published event from its dashboard. For restricted events, leads review the content before sharing it with all club organizers. Older restricted templates with no sharing review are visible only to club leads. Review copied dates, contact, resources and access before publishing. Each copy starts with a fresh URL and empty registrations, private audience and operational records.

Existing event links and creator attribution carry forward during the upgrade. Saved event drafts become shared working drafts. Personal recovery copies stay private. The upgrade keeps similarly named clubs separate. An administrator can review those clubs by ID and appoint or recover their leads.

Use **Resources** in a published event's workspace to add a link or PDF, replace it or pin it to the event overview. The event's visibility controls who can see its resources. **Reports** shows capacity, registrations, incomplete teams, submissions, unique verified arrivals and urgent-alert acknowledgments for events you manage. For a date range in IST, the report and CSV identify matching sessions and show arrivals on the selected dates alongside the event or session totals.

### Venue changes and urgent alerts

Open a live session under **Run event** and choose **Change venue and notify**. Enter the new location and reason, preview the message and audience, then confirm. The event page, student schedule and check-in desk use the updated location. Existing passes remain valid and each arrival keeps the location recorded at check-in.

Use **Announcements** to send or schedule urgent inbox and email alerts, edit or cancel a pending alert, and review delivery and acknowledgment. Students open **Notifications** to acknowledge an alert. Organizers can request one follow-up per eligible recipient. Recipients awaiting initial delivery receive the reminder after that delivery finishes. Rally rechecks eligibility before sending and stops venue alerts when the session ends. The report tracks SMTP acceptance and acknowledgment separately and flags uncertain deliveries for review.

Local urgent email is written to `~/.rally-local/event-alerts.txt`. For deployment, set `RALLY_ALERT_FROM` if urgent email needs a dedicated sender. Otherwise Rally uses `RALLY_MAIL_FROM` with the configured SMTP transport.

## Other workflows

- **Organizers** draft, publish and run their own club events. They set the event details, venue, participation mode, dates, deadline, capacity, team sizes, rules and contact.
- **Students** can register individually, start open or private teams, join with a code or accept an invitation. Confirmed in-person and live online commitments block overlaps. Team invitations and tentative rounds do not reserve the student's time.
- **Organizers** manage duties, announcements, additional rounds and shortlists. Moving a session into a conflict prompts a choice. Declining or missing the response deadline for a moved main session releases the seat.
- **Campus administrators** maintain class dates, teaching assignments, cancellations and effective enrollment dates in **Academic calendar**. Matching recalculates after corrections.

### Academic CSV imports

Open **Academic calendar → Import** and assign faculty IDs and student roll numbers under **Campus identifiers**. Download the timetable and enrollment templates, then import timetable records before enrollments. Use IST and either `YYYY-MM-DD` or `DD-Mmm-YYYY` dates. Enrollment date ranges include both endpoints.

**Add and update** previews changes while keeping records omitted from the upload. **Replace previous imports of this type** also previews omissions across previously imported records. It cancels omitted classes to preserve history and removes omitted enrollment ranges. Classes match by course, section, date, and start time. Enrollment ranges match by student, course, section, and effective start date. Use the **Timetable** or **Enrollments** editor to correct an individual record.

The timetable editor lists existing dated enrollments under each affected class. Review and remove them before repurposing a class for another course or section. Campus identifiers and effective enrollment ranges remain available to administrators after an account changes roles.

## Implementation and limits

React, TypeScript, Vite, Tailwind CSS and custom CSS power the UI. The [event template](src/Microsite.tsx) and [organizer workspace](src/Studio.tsx) use a [shared schema](shared/site.js). Express runs on Node.js with Zod request validation and SQLite transactions. [Actions](server/actions.mjs) handle registration and schedule changes. [Competition workflows](server/sites.mjs) manage access, applications, submissions, evaluations and publication. [Attendance](server/attendance.mjs) handles session-specific signed codes, verification and class matching. [Queries](server/read.mjs) build role-specific views.

Socket.IO signals a change and each tab refreshes its own view. Polling provides a fallback. The tests cover competing registrations, invitation conflicts, rescheduling, QR encoding and decoding, supervised entry, duplicate scans, overnight sessions and class corrections.

Incomplete organizer edits go to the database on each change. The editor keeps a browser recovery copy when space permits and clears it after acknowledgment. Older local drafts migrate when their owner opens them. An outdated editor can save its version separately. Student bookmarks sync by account. See the [accounts and registration plan](docs/accounts-and-registration.md) for coverage and remaining work. Campus single sign-on, automatic timetable imports, multi-server broadcasting and academic record writeback remain outside this build.

See the [roadmap](ROADMAP.md) for remaining work, the [development guide](AGENTS.md) for code and testing conventions, the [product specification](PRODUCT.md) for the broader design and the [v1 brief](PROTOTYPE-v1.md) for the historical approval workflow.

The [reference library](docs/README.md) contains the original challenge, rulebook, research reports and academic reference. The [decision log](docs/DECISIONS.md) explains how the team selected the current workflows.

## Credits

OpenAI Codex assisted with product design, implementation, SVG illustrations, tests and documentation. The four sample photographic posters were made with OpenAI image generation. The project uses Lucide icons, Fontsource (currently importing Inter and IBM Plex Mono; CSS targets DM Sans Variable pending cleanup), react-markdown, qrcode and jsQR. Dependencies and locked versions are listed in [package.json](package.json) and [package-lock.json](package-lock.json).
