# Rally design decisions

These notes explain the decisions behind the [current design](../PRODUCT.md) and how they relate to the [source documents](README.md). The [roadmap](../ROADMAP.md) tracks remaining work.

## Follow one student through the entire event

The Clubs and Events track connects several tasks that often happen in different chats, forms and spreadsheets. A club publishes an event, students form a team, a verifier checks each arrival and instructors see relevant class overlaps. A common roster lets each role work from the same registration.

## Keep academic decisions with instructors

The original 18-step workflow included requests, decisions and changes to academic records. The later instructor workflow narrowed Rally's role to providing evidence. The [v1 brief](../PROTOTYPE-v1.md) preserves the earlier design.

Event publication still has a review step. Registration and team acceptance establish eligibility. Only a verified arrival generates a class match. Each instructor sees their own dated classes and applies the relevant policy outside Rally. The application cannot infer continuous presence or award attendance from a check-in.

For example, an arrival at 4:20 PM during a 3–5 PM lab yields a possible 40-minute overlap. If the organizer ends the session at 4:35 PM, that estimate falls to 15 minutes. A class that ended before arrival stays off the list.

## Reserve time only for confirmed live commitments

| Situation | Decision and reason |
| --- | --- |
| Two confirmed in-person or mandatory live online sessions overlap | Block the newer registration so one student cannot occupy both places. Show the student the overlap and their existing commitment. |
| A class overlaps the event | Warn the student privately. The course policy determines any academic consequences. |
| A submission window overlaps or one session starts as the other ends | Allow entry because the student has no simultaneous live obligation. |
| An invitation or potential later round overlaps | Leave existing commitments intact. Check again at acceptance. |
| An organizer moves a session into a conflict | Ask the affected student to choose. Release a moved main-session seat on decline or expiry. |

Enforce these rules on the server alongside capacity checks. Other students and team organizers only need to know whether a person can join. They have no need for that person's timetable.

## Verify each person separately

A team captain cannot establish another member's presence. Each eligible student gets a session-specific pass. Verifiers check identity at the venue, and an organizer can record a supervised exception with a reason. Duplicate scans preserve the first arrival. Corrections, cancellations and timetable changes recalculate affected class lists.

## Use different interfaces for different tasks

Students browse illustrated event cards, compare dates and find teammates. Verifiers need a quick identity check. Instructors need a compact list grouped by course and date. The hybrid design gives students a visual discovery page and staff focused views of the same data.

## Keep setup portable

The demo uses React, TypeScript and Vite with an Express API, SQLite and Socket.IO. Seeded fictional data and a simulated IST clock make the walkthrough repeatable on another computer without a separate database service. Git carries the source and fixtures. Each checkout keeps its own local database. Real deployment still needs verified identities, controlled access and campus-approved data sources.
