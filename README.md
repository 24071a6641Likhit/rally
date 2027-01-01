# Rally · Campus clubs and events

[Open Rally](https://rally-campus-demo.onrender.com/) · [Try Campus Ideas Challenge](https://rally-campus-demo.onrender.com/events/campus-ideas-challenge)

**Dev Duel · Beyond the Group Chat · Clubs and events**

A Google Form tells a club who signed up. When two events overlap, the venue changes or only half a team arrives, volunteers still have to reconcile a spreadsheet, a chat thread and a paper register. Rally connects those decisions to one event record.

## Try the hosted app

To use your own student account, choose **Create account**, enter an email you control and verify the code. Use fictional profile details. You start as a student. Open the challenge above after signing in, review its deadlines and register if enrollment is open. The hosted campus uses real time in India and saves changes. Allow time for the service to wake up.

### Live demo accounts

Open [Rally on Render](https://rally-campus-demo.onrender.com/) and choose **Sign in** with any account below. These fictional accounts are shared. Use a separate tab for each role. Changes persist and are visible to other visitors. Use sample data only and leave existing entries and account settings intact.

For a quick walkthrough, open [Campus Ideas Challenge](https://rally-campus-demo.onrender.com/events/campus-ideas-challenge) as **Lia Dey** and look for the Borrow Shelf entry. In another tab, sign in as **Mohan Jain**, switch to Coding Club and open the same event's submissions. For a repeatable check-in exercise, use the [local demo](#run-locally).

| Name | Role and club | Live sign-in email | Live demo password |
| --- | --- | --- | --- |
| Dr. A. Mehta | Instructor | `faculty@rally.example` | `2XwQhqAfIURtSpAWq3Eb00QU` |
| Dr. S. Iyer | Instructor | `math@rally.example` | `BxCF_4FBuZoZld1YWo003YV0` |
| Mira Das | Organizer · Astronomy Club | `club@rally.example` | `9hadfcTT1y_1tlykwN5xiq7d` |
| Mohan Jain | Organizer · Coding Club | `code@rally.example` | `iRbLHv6ercFWJ0jhmyd04Z3Z` |
| Neil Bose | Organizer · Design Club | `art@rally.example` | `gnU_TgP0LdyYiqlaxmaWI7aV` |
| Om Shah | Organizer · Basketball Club | `sport@rally.example` | `X57UEs3jg1-D1iKF4atUoN1C` |
| Sara Roy | Organizer · Music Club | `music@rally.example` | `XM5cjtKTvMJKOguFVexuHNtj` |
| Tia Pillai | Organizer · Photography Club | `photo@rally.example` | `d0T5DFnWY3RRT69ijr8abvKm` |
| Anika Rao | Student | `anika@rally.example` | `7OYnKu-biKdF3TRzRD2y8XYc` |
| Arjun Sen | Student | `arjun@rally.example` | `2pZJ0PzzQLmaG_LafadcthSu` |
| Dev Nair | Student | `dev@rally.example` | `qAduMJMxrgoW_MeAT6aXJy2V` |
| Isha Patel | Student | `isha@rally.example` | `4ep__6StaWX2H-wIknuZSn-k` |
| Lia Dey | Student | `lia@rally.example` | `EMsUEvy_JAE45EdjUC7Ceb2c` |
| Zoe Roy | Student | `zoe@rally.example` | `I19PSugcAlVPWviyTazN6KG7` |
| Asha Bose | Verifier · Astronomy Club | `gate@rally.example` | `4qYRfrKJVQHp_1oorDSj0TRu` |

## Follow one event

1. A club organizer publishes a schedule, capacity and team rules. Share the event link in an existing group chat so one club can start independently.
2. Students join a team or invite classmates. A pending invitation leaves the student's calendar free. When they accept, the server checks capacity and conflicting live commitments again.
3. If a room changes, the organizer previews the audience and sends an alert. The schedule updates, the pass stays valid and the organizer can distinguish acknowledgment from email acceptance.
4. At the door, a verifier checks each student's pass and identity. A team registration alone supplies no evidence of arrival. Instructors see verified arrivals matched to their own overlapping classes and decide attendance separately.

## Run locally

Install Git and Node.js 24 with npm. No cloud account or API keys are needed for the local sample.

```sh
git clone https://github.com/24071a6641Likhit/rally.git
cd rally
npm ci
npm run demo
```

Open [the sample campus](http://127.0.0.1:4174/) and [Rally Mail](http://127.0.0.1:4174/mail). Use a separate tab per role. The mailbox captures invitations, alerts and verification codes locally. The mailbox and temporary credentials are visible to anyone with access to that local port. Keep it private. Restarting resets this in-memory campus.

### Local demo accounts and passwords

These logins work only with **`npm run demo`** at http://127.0.0.1:4174/. No email verification is needed. They do not work on Render or in the development database. The alternative `npm run demo:mail` generates a random password shown under **Demo logins** in Rally Mail.

| Name | Role and club | Sign-in email | Demo password |
| --- | --- | --- | --- |
| Dr. A. Mehta | Instructor | `faculty@campus.example` | `RallyDemo2027!` |
| Dr. S. Iyer | Instructor | `math@campus.example` | `RallyDemo2027!` |
| Mira Das | Organizer · Astronomy Club | `club@campus.example` | `RallyDemo2027!` |
| Mohan Jain | Organizer · Coding Club | `code@campus.example` | `RallyDemo2027!` |
| Neil Bose | Organizer · Design Club | `art@campus.example` | `RallyDemo2027!` |
| Om Shah | Organizer · Basketball Club | `sport@campus.example` | `RallyDemo2027!` |
| Sara Roy | Organizer · Music Club | `music@campus.example` | `RallyDemo2027!` |
| Tia Pillai | Organizer · Photography Club | `photo@campus.example` | `RallyDemo2027!` |
| Anika Rao | Student | `anika@campus.example` | `RallyDemo2027!` |
| Arjun Sen | Student | `arjun@campus.example` | `RallyDemo2027!` |
| Dev Nair | Student | `dev@campus.example` | `RallyDemo2027!` |
| Isha Patel | Student | `isha@campus.example` | `RallyDemo2027!` |
| Lia Dey | Student | `lia@campus.example` | `RallyDemo2027!` |
| Zoe Roy | Student | `zoe@campus.example` | `RallyDemo2027!` |
| Asha Bose | Verifier · Astronomy Club | `gate@campus.example` | `RallyDemo2027!` |

### Walkthrough for judges

The sample clock starts at 4:20 PM IST on 8 January 2027. Start with Anika, Asha and Dr. Mehta in three tabs.

1. As **Anika Rao**, open Cosmic Quest. Anika is already on team Stargazers. Check the venue change to Innovation Hall in Notifications and acknowledge it. Try registering for Sonic Bloom. The two live sessions overlap, so Rally blocks the second commitment.
2. As **Asha Bose**, open **Check-in desk**, choose Cosmic Quest and verify Anika's personal pass. Confirm the simulated ID check and arrival.
3. As **Dr. A. Mehta**, open **My classes** and inspect the CS 203 lab roster. Anika now appears alongside the existing sample arrival.
4. As **Mira Das**, open Cosmic Quest and review the urgent alert acknowledgments. To explore team invitations, find the Pixel Pushers invitation in Anika’s local mailbox.

## Development and testing

For regular development, stop the sample with Ctrl+C and run `npm run dev`. Open [localhost](http://127.0.0.1:4173/). The default database is `rally-v2.sqlite`. Set `RALLY_DB` to choose a different file and `PORT` to change the port. Local verification codes go to `~/.rally-local/inbox.txt` without SMTP. Keep these files private.

Run `npm test` for the automated suite, `npm run build` for TypeScript checks and the Vite bundle, and `npm start` to serve the built app. See the [hosting guide](docs/hosted-pilot.md) for Render settings, database migrations, file storage and mail configuration.

## How it works

| Layer | Responsibility |
| --- | --- |
| React, TypeScript, Vite and Tailwind CSS | Event pages, registration, organizer tools and the check-in desk |
| [Node.js and Express](server/index.mjs) | Session and workspace checks, Zod validation and role-specific API responses |
| [Registration](server/actions.mjs) and [attendance](server/attendance.mjs) | Transactional capacity and overlap checks, session-specific passes, verified arrivals and dated class matching |
| [Persistence](server/cloud-store.mjs) | Local SQLite or a hosted SQLite working set backed by Supabase Postgres records and private file storage |
| Socket.IO and polling | Signal changes so each tab fetches the records its role can see |

Rally's own backend enforces the event rules. On Render, one Node process queues writes. A database function checks the expected campus revision before committing a batch. The hosted design reuses SQLite constraints while keeping durable records outside the web service. The working set must fit in memory. A larger rollout would need native Postgres queries and a separate scheduler. Sleeping services can delay alerts. Campus SSO and automatic attendance writeback are outside this pilot.

The [tests](tests/) exercise competing registrations, invitation conflicts, duplicate scans, schedule changes, alert delivery and roster corrections.

## Credits and AI disclosure

OpenAI Codex assisted with product design, implementation, SVG illustrations, tests and documentation. OpenAI image generation produced the four sample photographic posters.

The Twilio Voice AI sample listing is based on the [Devpost challenge brief](https://twilio.devpost.com/). It is example content for demonstrating event pages.

The project also uses Lucide React, Fontsource Inter and IBM Plex Mono, react-markdown, qrcode, jsQR, @node-rs/argon2, cookie, express-rate-limit, Nodemailer and Prettier. See [package.json](package.json) and [package-lock.json](package-lock.json) for packages and resolved versions.
