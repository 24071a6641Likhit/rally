# Rally · Campus events and verified check-ins

**Product specification v2.1 · Dev Duel · Clubs and events**  
**Status** — This document describes the target design. See the [local demo](README.md) for implemented features and limitations. The [v1 prototype](PROTOTYPE-v1.md) used an earlier approval workflow.

**v2.1 update.** [Registration conflict rules](#registration-conflict-rules) now block double-booking of confirmed live commitments. Academic clashes remain private warnings. The instructor dashboard still depends on verified arrival.

> A student arrives at a club event at 11:20. By 11:21, the instructor teaching their 11:00 class can see when and where the student checked in. A lecturer whose class ended at 10:55 sees nothing. Neither instructor has to complete a form.

[Scope](#1-scope) · [Screens](#2-screens-and-access) · [Event form](#3-club-event-form) · [Teams](#4-registration-and-teams) · [Verification](#5-verifying-arrival) · [Class matching](#6-matching-check-ins-to-classes) · [Changes](#7-corrections-and-recalculation) · [Data](#8-data-and-service-design) · [Build order](#9-build-order) · [Acceptance tests](#10-acceptance-tests) · [Demo](#11-four-minute-demo) · [Sources](#12-decision-record-and-sources)

## 1. Scope

A club knows who registered. A volunteer knows who arrived. An instructor knows which students belong to a class. Today those facts may be split across forms, chats and spreadsheets. Rally connects them through a **verified arrival for one person at one event session**. A club can share a single event link in its existing group chat. A student can use it without installing an app.

The central question for a teacher is “Which students in this period checked in to an event whose schedule overlaps it?” The product deliberately leaves the academic decision with the instructor, using their usual register, spreadsheet or portal. Students remain responsible for any separate permission their institution requires.

| Evidence | What Rally can show | What it cannot establish |
| --- | --- | --- |
| Registration or accepted invitation | Intention to participate and eligibility for the round | Arrival |
| Authorized check-in | Identity, role, session, location and actual arrival time | Continuous presence or absence from class |
| Scheduled overlap | How much of a class falls inside the remaining event window | Time physically spent at the event or entitlement to credit |
| Later check or recorded exit | A further observation or a shorter applicable window | An academic attendance decision |

**Release scope.** A campus-only, mobile-friendly website covering event publication, individual and team entry, assigned duties, shortlisting, on-site check-in, private conflict alerts, targeted announcements, a read-only class list and traceable corrections. Support one-off, overnight and separately checked daily sessions. Use synthetic academic records in the hackathon.

**Outside this release.** Leave requests, bulk academic approvals, instructor tasks, attendance percentages, grade changes, automatic on-duty marks, eligibility thresholds for credit, compulsory checkout, ERP writes and certificates implying academic credit. Also defer payments, automated judging, generic chat, recommendation engines and full offline operation. Do not present assumed institute APIs as working integrations.

## 2. Screens and access

The same person can hold several roles. Authorization depends on the active task, institution, assignment, resource and time. The server checks each read and write. Switching views alone grants no rights.

| Person | Navigation and primary action | Data boundary |
| --- | --- | --- |
| Student | Discover → Event → Register or join. My events → Team, pass, updates and check-in history. My schedule → Classes, rounds and duties. | Own conflicts, invites and history. No other student's timetable. |
| Team lead | My events → Team → Invite, manage accepted members, transfer leadership. | Own team and a limited staffing warning. No outside event titles, courses or private invitation lists. |
| Club coordinator | Club events → Create, roster, rounds, shortlist, verifier shifts, announcements, corrections. | Assigned club and sessions. No course rosters, academic decisions or unrelated events. |
| Gate volunteer | Assigned session → Scan pass → Confirm identity. | Minimal name, roll number, eligibility and role for this session only. No bulk academic or participant export. |
| Event reviewer | Proposals → Approve publication, request changes or reject with reason. | Assigned proposals only. This decision concerns the event listing. |
| Instructor | Today → Class → Students. Date picker for history. | Only the assigned class, its enrolled students with relevant arrivals and necessary correction history. There is no approval queue. |
| Academic administrator | Calendar → Imports, enrollment, teaching assignments, exceptions. | Scoped academic data maintenance, import quality and access review. No attendance-writing capability. |

### Student view

- **Discover** shows a featured event and searchable cards with artwork, title, club, next session, mode, venue, team size, registration deadline and availability. Filter by category, date, mode, registration status and individual/team format. Preserve the current poster-led layout. A bookmark never consumes capacity.
- **Event details** separate registration dates from event dates. Show the schedule, advancement conditions, duties, eligibility, rules, contacts and a private conflict preview before joining. Indicate when a future round depends on selection.
- **My events** shows the next useful action for each entry, such as accepting an invitation, finding one more member or opening a pass. Display a pass only for an eligible person and session. After scanning, show the actual time, verification state and a way to report an incorrect record.
- **My schedule** shows dated classes, confirmed event sessions, conditional rounds and assigned duties together. Show each commitment's status in text and link conflicts to the relevant registration or pending choice. Display the timetable source, last successful import and missing coverage. A student can report an error. Personal planning entries never create instructor records.

### Instructor view

Default to today in the campus time zone. Show every assigned period, including zero counts. A date picker and previous/next controls support historical lookup. Show last refresh time and an explicit stale-data warning on connection loss.

```text
Today                                         Updated 11:20:03 IST
10:00–10:55   MA 101 · A   Lecture             0 students
11:00–11:55   CS 203 · B   Tutorial            1 student
14:30–15:55   EE 204 · A   Lab                 1 student

CS 203 · B      11:00–11:55      Tutorial
Anika Rao · DEMO-001                         Arrival verified
Cosmic Quest · Astronomy Club · Participant
Event 09:00–17:00    Session 09:00–17:00    Check-in 11:20
Partial scheduled overlap · 11:20–11:55 · 35 min
Arrival verified at 11:20. Continuous presence is unknown.
```

The sample uses fictional records. Each class shows **distinct students**. Expand a student to see multiple event/session sources, each with its own event dates, times, club, role, verification and overlap. Keep the course code, name, section, date, period and type visible in the class header. If a class has not started, label the overlap as scheduled. Use text alongside status colors. Teachers can consult the list and leave without clicking any confirmation or recording attendance.

### Gate and accessibility

Use large touch targets, keyboard navigation, readable labels, clear focus and text feedback. At the gate, show the session and venue throughout. Distinguish “Checked in at 11:20”, “Already checked in at 11:20”, “Wrong round”, “Not eligible” and “Verification pending”. Provide a staffed identity check for students without a usable phone. Avoid displaying the previous student's details after a scan.

## 3. Club event form

Use a short form with conditional sections. A one-hour talk should require one session and no team or advancement settings. A festival may group several independently registered events.

| Section | Required to publish | Conditional or optional |
| --- | --- | --- |
| Identity | Authorized host club, responsible coordinator, title, format, subject category, summary, description, club contact | Co-hosts, festival, topics, skills, language, logo, poster with alt text or default artwork |
| Registration | Opening and closing instants, eligibility, individual/flexible/fixed entry, minimum and maximum including leader, capacity unit and limit or unlimited | Programme/year restrictions, recruitment, confirmation cutoff, replacement cutoff, screening questions, waitlist |
| Schedule | Named round, at least one dated session, time zone, start, end, mode, venue or joining instructions, and whether each activity is mandatory live, optional or asynchronous | Separate mandatory reporting time, setup and volunteer shifts, assigned tracks or heats, speaker, equipment and accessibility information |
| Progression | Who can enter each round and who can publish the roster | Shortlist from a specified earlier round, delivery link, submission deadline, judging criteria, results date |
| Gate plan | For physical sessions, allowed arrival window, assigned verifiers, identity method and whether one check-in covers the session or separate check-ins are required | Approved early setup, additional individual checkpoints, manual fallback supervisor |
| Rules and communication | Participation rules, cancellation terms, contact and announcement audience | Brief, files, prize terms, certificate conditions, external links, travel and logistics |
| Review | Preview public card and full page, validate schedule, show required approval or configured exemption | Approval reference, private reviewer note and revision history |

**Ownership.** The institution supplies identities, academic enrollment, timetable and teaching assignments. Clubs supply the listing, eligibility, schedule and operational roster. Students supply team choices, consent and necessary event answers. Rally derives counts, warnings, verification history and class matches. Do not collect a second copy of data already available from the institution. Keep private links, phone numbers and extended registration answers off public listings.

**Publication.** Draft → review if required → published → registration closed → completed. A returned proposal can be edited and resubmitted. Rejection keeps it private. Cancellation blocks further entry and check-in. Changing a published schedule creates a revision, rechecks affected students and updates the event page. Notify confirmed members, affected volunteers and relevant invitees of material changes. A room change should reach participants even if they missed the group chat.

**Time validation.** Record full dates and times with a time zone. Show IST for this demo. Require a positive duration, valid team limits and a feasible reporting window. Warn if registration, equipment requests or shortlisting deadlines make attendance impossible. A multi-day submission window represents time to upload work. Only defined live sessions can generate schedule conflicts for physical attendance.

## 4. Registration and teams

1. **Choose an entry.** Individual is 1–1. Flexible can be 1–4 or 2–4. Fixed can be 3–3. Allow cross-branch participation unless explicit eligibility rules say otherwise. Offer open teams with a recruiting message and private invitations using a code, roll number or college email.
2. **Obtain consent.** A named invitation is pending until the student accepts. A code opens a preview requiring explicit confirmation. The leader counts once. Invited people consume no confirmed places. One student may hold one active competitive entry per event. Separate duty assignments do not create another team entry.
3. **Enforce capacity.** A forming team has fewer accepted members than required. Each accepted member occupies a person place. For team caps, track provisional team slots with a published expiry. Enforce venue limits separately. Recheck actor, schedule versions, eligibility, deadline, availability and team size under one write transaction. Never admit a late request merely because it was opened before close.
4. **Resolve changes.** Require replacement consent. Bind the proposed swap to the current outgoing member and team version. Replace atomically, preserving the old roster on failure. Transfer leadership on an eligible departure. Never transfer another member’s scan, consent or duties. At roster freeze, release incomplete teams' places and notify them. A waitlist, if enabled, has an explicit offer expiry and never bypasses eligibility.
5. **Advance rounds.** Round one uses confirmed entries. Later rounds use a published shortlist for the correct event, previous round and roster revision. Unselected students keep earlier evidence and lose later access and warnings. Check each participant individually. If three of four arrive, only those three can appear in instructor views. If the team is below the round minimum, flag the team for a documented coordinator decision about competing.

### Registration conflict rules

Check the student's **required live time** for each round, assigned heat or duty. Include mandatory reporting and individually assigned setup. Exclude the festival's overall dates, registration period, optional sessions and time allowed to upload work. A hybrid event can contain both a flexible upload window and a mandatory live presentation. Compare only the presentation. For alternative heats, check the selected heat and offer a free alternative when possible.

Compare full instants across dates. Two intervals overlap when `a.start < b.end` and `b.start < a.end`. Apply the strictest relevant result to the proposed action. A confirmed commitment includes an accepted place in a required live session, an accepted finalist place or a confirmed duty. An accepted team place that consumes capacity counts even while the team is forming. A tentative invitation or waitlist position does not.

| Situation | Result | Student experience |
| --- | --- | --- |
| Two incompatible mandatory in-person sessions, two mandatory live online sessions, or one of each | **Block** | Show the existing commitment, round, exact times and overlap. Offer **View existing registration** and **Go back**. No override or automatic withdrawal. |
| Confirmed volunteer, organizer or setup shift clashes with a required live session | **Block** | Resolve the conflicting assignment first. Two labels for the same compatible duty should share one commitment. |
| Lecture, tutorial, lab, quiz or examination overlaps an event | **Warn privately** | Show the affected class and allow registration. Explain that participation does not guarantee academic consideration. |
| Potential future round depends on selection | **Warn** | Allow initial entry and check again when the shortlist is published. |
| Pending invitation overlaps another commitment | **Warn privately** | Allow the invitation. Recheck on acceptance and block if accepting would create two incompatible confirmed commitments. |
| An asynchronous window, optional activity or back-to-back sessions with no shared time | **Allow** | No seat restriction from that pair. |
| A published schedule change or finalist offer creates a clash | **Resolve** | Keep the existing commitment protected. Ask the student to choose before the displayed deadline. |
| Withdrawal, cancellation, elimination or removal of a duty ends a conflict | **Recheck** | Immediately remove the obsolete restriction and refresh affected schedules. Never silently accept a pending invitation. |

**Example.** RoboWars runs 10:00–14:00 and CodeSprint runs 13:00–15:00. A student confirmed for RoboWars cannot register for the mandatory live CodeSprint round because the overlap is 60 minutes. If only a possible CodeSprint final overlaps, the student may register for the qualifier.

**Team invitations.** Let leaders send legitimate invitations without using roll-number lookup to probe availability. If acceptance is blocked, keep the invitation pending until resolved or expired. Give the leader only a local message such as “Member unavailable for this round” after an attempted acceptance, without revealing the competing event, class or time. A blocked member does not count toward the minimum. Permit a replacement before roster freeze.

**Finals and rescheduling.** Put the newly offered or moved session in **Needs decision** for that student. Show both commitments, the deadline, any effect on team size and the available choices. Protect the unchanged registration. A pending choice does not issue a pass for the conflicting session. If the student chooses the new time, revalidate eligibility, capacity and withdrawal rights before switching in one transaction. On failure keep the original place. If the deadline expires, release only the unresolved offer or moved session, notify the student and affected team, and preserve earlier rounds. If both sessions change together, protect the earlier confirmed place by default. Notify the coordinator if a team falls below minimum. If the conflict disappears first, cancel the deadline, restore an already accepted rescheduled place and leave new offers awaiting explicit acceptance.

**Server enforcement.** Preview conflicts before submission. Serialize changes for the same student across events and recheck all active commitments inside the transaction that allocates capacity. Apply this to individual entry, team creation, open joins, invite acceptance, replacements, waitlist promotion, duty assignment and finalist acceptance. Recheck the current session revisions and deadline after acquiring locks. A blocked request consumes no additional seat. Two tabs competing for overlapping live sessions can confirm at most one. Recompute existing commitments on schedule edits, including changes after registration closes.

### Two different checks

| Check | When | What each person learns |
| --- | --- | --- |
| Planning conflict | Before registration, at invitation acceptance, when another commitment is added, and after schedule, duty, roster or shortlist changes | Student sees exact clashes. An accepted team's lead sees only a local staffing risk. Pending invitations stay private. |
| Instructor list | On a valid individual scan and on later corrections | Authorized instructors see actual arrival and the scheduled intersection with their class. Registration, invitations, warnings and a team submission cannot trigger this list. |

For a staffing warning, split the round at conflict boundaries and count distinct available people in each interval. Never infer an absence from a warning. Save a student's choice to continue only for a warning, tied to the schedule revision they saw. A changed schedule requires a fresh check. A previous warning acknowledgement cannot override a block.

## 5. Verifying arrival

- The authorized verifier selects a session, scans an individual pass and compares the returned identity with the student's institutional identity. A shared screenshot, public QR, team lead's scan or login alone is insufficient evidence.
- Validate institution, role, session revision, verifier assignment, registration or approved duty, published shortlist, check-in window and cancellation state. A verifier cannot certify themselves. Provide an independently reviewed manual exception when equipment fails.
- Save the student, event, session, role, actual check-in instant, verifier, method, venue, receipt time and verification state. Use a unique admission per student and session plus a unique receipt per operation. A retry returns the original timestamp. A changed payload cannot reuse a receipt.
- Immediately match a valid arrival. **No checkout, club lock, final submission or faculty acknowledgement delays visibility.** A later exit or additional observation can refine the record. Preserve separate visits if re-entry is supported. A second venue never proves uninterrupted presence at the first.
- For an unresolved competing physical scan, flag the disputed evidence and route it to an independent reviewer. Keep unrelated students visible. Show a pending receipt for unverified offline claims. Never represent those as verified arrivals.
- A session that spans midnight retains the original arrival on both dates. If the club defines a new daily session, require its own check-in. A remote submission may count for competition progression but creates no physical arrival.

## 6. Matching check-ins to classes

### Academic setup

Import departments, programmes, people, student enrollments, sections, assigned teachers, academic segments, recurring slot definitions and dated exceptions. Validate foreign keys, freshness and coverage before replacing a working import. A truncated import must not silently unenroll students. A missing mapping produces “Timetable incomplete” and an admin exception, never an assertion that the student is free.

Expand recurring slots into dated meetings for the active segment. Apply holidays, actual class moves, cancellations, makeup sessions, labs, tutorials, exams, section changes and substitute assignments. Store an explicit extension only when confirmed. One slot code may have several weekday/time combinations. A department name or roll-number prefix cannot identify an elective or minor enrollment.

The [January–April 2027 calendar](https://iith.ac.in/academics/assets/files/calendars/IITH-Academic-Calendar-Jan-Apr-2027.pdf) places segments 1–2 on Jan 4–Feb 8, 3–4 on Feb 9–Mar 15 and 5–6 on Mar 16–Apr 27. Use the individual segment boundaries, including spans such as 1–3 and 4–6. A Monday slot may change subjects across those blocks. Store term-specific data, including department overrides, instead of embedding one timetable in code.

### Matching rule

Use full instants, including the date. Use half-open intervals so a class ending exactly when someone arrives has zero overlap. For each valid arrival, select that student's effective enrollments and active dated meetings across the full session window.

```text
start = verified arrival time
end   = actual early end if recorded, otherwise scheduled session end
end   = earlier of end and any reliable individual exit or applicable duty end

for each active, enrolled meeting:
    left  = later of start and meeting start
    right = earlier of end and meeting end
    if left >= right: skip
    label = Full scheduled overlap if both meeting boundaries are covered
            Partial scheduled overlap otherwise
    retain the check-in source, meeting, student, left, right and label
```

A valid early arrival requires a defined reporting or setup window for that person. Never grant an automatic lead-in. A 12:05 scan begins at 12:05 even if the round began at noon. Include short intersections without any minimum credit threshold. A valid scan with no matches stays in the student's history.

Count one person per canonical class occurrence. Group all applicable sources under that person. Keep distinct roles and source times. If displaying total scheduled overlap, merge intersecting intervals before summing, keeping gaps. Never call this total verified attendance. Check the viewer's current teaching rights on every request, including historical reads and live updates.

### Worked example

A student arrives at 11:20 for a 09:00–17:00 event. At 14:45 the organizer records an early end.

| Meeting | Immediately after arrival | After the early end |
| --- | --- | --- |
| 10:00–10:55 lecture | No row | No row |
| 11:00–11:55 tutorial | Partial, 35 minutes | Partial, 35 minutes |
| 14:30–15:55 lab | Full scheduled, 85 minutes | Partial, 15 minutes |
| 16:00–17:25 lecture | Partial, 60 minutes | Removed from active list, prior display marked corrected |

These are four independent examples of class intersections. The student’s arrival is verified at 11:20. The system cannot establish how long the student stayed.

## 7. Corrections and recalculation

Recalculate on meeting changes, new or backdated enrollments, instructor reassignment, event/session edits, recorded early ends, invalidated scans and cancellations. Compare the **union of previously matched and newly relevant classes**. Rebuild each affected student/class pair from all remaining valid sources. Removing one event must not erase another valid source.

- A venue or end-time correction to the same occurrence updates its evidence. A postponed session on another date requires fresh verification. Never shift yesterday's scan onto tomorrow's roster.
- An authorized coordinator revokes a bad check-in with a reason. Remove it from active counts, retain a linked correction and show the change to affected, still-authorized viewers. A student can report a mistaken record without editing the evidence.
- Cancellation blocks new scans immediately. A cancelled session cannot supply an active match. Keep prior receipts and correction history. Use **ended early** when a session actually took place for a shorter time.
- Record who changed what, why, when and which revision superseded the old one. Restrict private explanations. Earlier revisions remain accessible only within institutional retention and access rules. Apply the same restrictions to notices, exports and caches.
- On reconnection, reload current authorized data. A delayed update must never reinstate a revoked check-in. Old instructors lose access immediately after reassignment. Never ask a teacher to confirm a correction.

## 8. Data and service design

Keep React, TypeScript, Vite and the existing Express service. SQLite with foreign keys and serialized short writes is adequate for one demonstration instance with persistent storage. Use PostgreSQL if deploying multiple writers. The next build needs a new model for dated meetings and evidence. A single present/absent flag cannot supply an arrival time.

| Records | Relationship and invariant |
| --- | --- |
| Person, account, institution, role assignment | Stable person ID, scoped permissions with validity dates. Email and roll number are identifiers that can change. |
| Term, segment, slot occurrence, exception | Multiple weekdays per slot. Materialize dated meetings with stable IDs and revisions. |
| Course, section, enrollment, teaching assignment | Many students and teachers per section with effective dates. A canonical meeting can have cross-listed aliases. |
| Club, event, revision, round, session | One club owns publication. Multiple rounds may have multiple dated sessions with independent verification rules. |
| Entry, membership, invitation, roster revision, shortlist | Accepted membership, eligibility for a round and an individual arrival are separate facts. |
| Student commitment, conflict choice | Link each required interval to its student, role, session revision, source and confirmation time. Track the protected place, conflicting offer, expiry and resolution. Derive restrictions from active intervals rather than a permanent blocked flag. |
| Duty, verifier assignment, check-in, observation, correction | One person may have compatible roles. Store observations as rows with unique checkpoint IDs. Preserve original arrival across retries. |
| Class match and source | One student/meeting pair, multiple source records linked to the relevant session and schedule revisions. Rebuildable from valid facts. |
| Notice, audit event, import run | Audience, source, actor, revision, timestamps, freshness and outcome. Never include private causes in a team notification. |

**Service behavior.** Derive identity from the authenticated session. Never trust a role selector or student ID as authorization. Provide separate server responses for student, coordinator, gate and instructor tasks. For the demo, isolate each visitor's fictional campus while allowing linked role views within one demonstration.

| Proposed operation | Result |
| --- | --- |
| List current instructor's meetings by date | Assigned periods, distinct counts, update timestamp and data quality indicators |
| Read one meeting's participation | Authorized grouped students, check-ins, scheduled overlap and corrections |
| Verify one session pass | Idempotent receipt and immediate match computation |
| Revoke an arrival or end a session early | Reasoned revision, changed counts and affected-view refresh |
| Import a timetable revision | Validation report, staged changes and reconciliation of affected meetings |

Commit a successful scan and its matches together for the demo. Let open dashboards receive a scoped change notification and re-fetch the authorized list. Fall back to polling and refresh on focus. Target updates within five seconds while online. Show the last successful refresh during an outage. For larger imports, stage revisions and publish a coherent version. Index session eligibility, student enrollments, meeting times, teacher assignments and student/session uniqueness. Avoid sending a campus-wide snapshot to every device.

## 9. Build order

| Priority | Work | Exit condition |
| --- | --- | --- |
| 1 · Core demonstration | Use fictional dated classes, two lecturers, one event and a staffed gate. Replace the academic request screen with Today and class detail. | One check-in changes the correct class count in a second tab. Registration alone changes nothing. |
| 2 · Evidence integrity | Add supervised scan validation, replay protection, cross-section access checks, early end, cancellation and revocation. | Demonstrate a duplicate scan and a corrected instructor list without writing academic records. |
| 3 · Clubs and teams | Add named acceptance, full date ranges, mandatory session windows, registration blocks, My schedule, shortlist choices and announcements. | Competing registrations cannot double-book a student. A mixed-branch team progresses. Only eligible individuals who scan appear. |
| 4 · Calendar and delivery | Load term data and exceptions, test overnight and separate daily sessions, isolate demo accounts, deploy, update setup and video. | Judges can use a clean fictional scenario on mobile and desktop. |
| Later | Additional event formats, waitlist automation, more checkpoint types, institutional sign-in and sanctioned synchronization. | Validate with campus stakeholders before any real-data pilot. |

**Migration from v1.** Retain the public discovery layout, event review, validated forms, transactional registration and useful tests. Replace student-entered authoritative schedules with imported meetings. Retire the academic delegation, request, decision, outcome, acknowledgement and grade-correction actions and their UI. Split the old end-event action from live gate verification. Preserve the old demo database separately. Never invent check-in timestamps from old registrations or post-event status flags. Update the README and replace obsolete workflow tests only as the new behavior ships.

**Submission.** Provide a public source repository with genuine development history, setup and architecture notes, library credits and AI disclosure. Provide a working deployment with a fictional demo login and a 3–5 minute video. A local preview alone is insufficient. The live URL and video are deliverables, independent of this design.

## 10. Acceptance tests

These are planned tests for v2. The existing v1 test results cannot establish these outcomes.

| ID | Exercise | Expected result |
| --- | --- | --- |
| T01 | Register, accept an invitation and open the pass without scanning. | Instructor count remains zero. |
| T02 | Scan at 11:20 in the worked example with the instructor page open. | Correct periods update within five seconds online, including the 35-minute partial overlap. No checkout or teacher action. |
| T03 | Rescan the same pass concurrently. | One receipt and one arrival time. A changed payload cannot overwrite it. |
| T04 | Scan at a class end or during a free day. | No zero-length matches. Student still sees the arrival. |
| T05 | Scan three of four teammates, then attempt to scan an eliminated student at the final. | Three separate arrivals. Eliminated student has no final-round entry. |
| T06 | Compare a continuous overnight session with two daily sessions. | Original timestamp carries over only in the continuous session. Day two otherwise requires another scan. |
| T07 | Reuse a slot for another segment and change the student's section. | Only the class effective on the relevant date is matched. No stale access. |
| T08 | Cancel a class, move a meeting or end the event early. | Remove obsolete rows and recompute shortened overlaps, including the worked example. |
| T09 | Give one student two relevant event sources, then revoke one and finally both. | One student row, then one remaining source, then zero active rows and a correction trail. |
| T10 | Try another instructor's class URL and change a teaching assignment. | Unauthorized reads and subscriptions fail, including historical access. |
| T11 | Submit an incomplete timetable import. | Preserve the last valid data, flag missing coverage and allow independent check-in. |
| T12 | Try a screenshot without matching identity, self-verification and a dead phone. | Reject unsupported checks. A supervised alternative can issue a traceable receipt. |
| T13 | Submit competing last-seat accepts and a swap that loses its target. | One final seat assigned. Failed swaps leave the original roster intact. |
| T14 | Join another event, move a later round and then eliminate the student. | Both schedules refresh. Private details never appear in leader responses. Obsolete warnings clear. |
| T15 | Try an early participant scan beside an approved setup volunteer, then a late scan at 12:05. | Only the authorized earlier role can enter early. No 12:05 arrival is backdated. |
| T16 | Cancel a session, reconnect a stale dashboard and replay an old update. | No new check-ins, no restored active rows, visible correction history. |
| T17 | Inspect student and instructor screens and service responses. | No academic award, percentage, decision form, required acknowledgement or academic write. |
| T18 | Approve a club proposal, change the room and notify a targeted roster. | Listing and relevant notices agree. Unrelated students receive no private details. |
| T19 | Reach a retention cutoff or remove access. | Student and instructor history obey permitted scope and retention. |
| T20 | Change a duty, advance a shortlist and try a conflicting second venue. | Revalidate roster and access, preserve valid evidence, flag contradictions without inferring continuous presence. |
| T21 | Try 10:00–14:00 against 13:00–15:00 for offline, live online and mixed pairs. | Each attempt shows the 60-minute clash and blocks the second place without an override. |
| T22 | Try an upload window, consecutive sessions and two separate required sessions within one festival. | All are allowed when required live time does not overlap. |
| T23 | Register during a lab, then during a confirmed volunteer shift. | Lab produces a private warning and allows entry. An incompatible confirmed shift blocks entry. |
| T24 | Invite a student with a confirmed clash and attempt acceptance. Withdraw the original commitment and retry. | First acceptance is blocked without consuming a seat or revealing the cause. A fresh acceptance can succeed. |
| T25 | Qualify for a conflicting final after a conditional warning. Try both choices and expiry. | Protect the original place until a valid switch. Expiry releases the offer. No pass is issued for an unresolved final. |
| T26 | Move a confirmed session into another commitment, then move it clear before the deadline. | Prompt for resolution, then clear the conflict and cancel the stale deadline. Preserve existing participation history. |
| T27 | Submit overlapping registrations for the same student concurrently in different events, each with spare capacity. | Exactly one succeeds. The other returns a conflict. No leaked seat or duplicate membership. |
| T28 | Promote a waitlisted student after a new confirmed commitment appears. | Recheck before confirmation. The promotion cannot bypass the conflict rule. |

**Coverage of the supplied workflow**

| Steps | Product area | Tests |
| --- | --- | --- |
| 1–5 | Academic setup, dated sections and updates | T07, T10, T11 |
| 6–9 | Event creation and publication | T18 |
| 10–13 | Registration, roles, conflict blocks and private warnings | T01, T13, T14, T20–T28 |
| 14–19 | Identity and live arrival | T02, T03, T05, T12, T15 |
| 20–27 | Automatic timetable matching | T02, T04, T07, T08 |
| 28–38 | Instructor dashboard, grouped counts and access | T01, T02, T09, T10, T19 |
| 39–43 | Independent academic decision | T17 |
| 44–49 | Overnight evidence and daily scope | T06, T20 |
| 50–56 | Changes and reversals | T07–T10, T16 |
| 57–60 | History and limits | T04, T09, T17, T19 |

## 11. Four-minute demo

| Time | Show |
| --- | --- |
| 0:00–0:30 | A coordinator needs a reliable roster, while a teacher needs only the students in one period. Show the published club event and its two rounds. |
| 0:30–1:15 | A student accepts a team invitation, sees a private clash and opens their eligible pass. The instructor’s list is still empty. |
| 1:15–2:10 | Verify the student at 11:20. In the other tab, open the 11:00 tutorial and show the partial overlap. The previous lecture stays empty. |
| 2:10–2:50 | Repeat the scan. Show one row. Show a teammate who never arrived and a different teacher who cannot access this section. |
| 2:50–3:35 | Advance the fictional clock to 14:45. Record early closure. The lab changes from full to partial and the later lecture loses its match. |
| 3:35–4:00 | Show the student's corrected history, the read-only instructor screen and the boundary between evidence and academic credit. |

## 12. Decision record and sources

The user's 60-point instructor workflow governs visibility, corrections and academic authority. The earlier 18-step flow describes wider institutional processes. Where the two differ, keep institutional publication review and remove required academic decisions from Rally.

| Input | How it informs this design |
| --- | --- |
| Dev Duel problem statement and rulebook | One demonstrable campus workflow, original backend, engineering depth, deployment, disclosure and video. |
| Unstop club event field guide | Conditional organizer fields and separate registration, activity and round dates. Suggested fields are product choices. |
| Campus events audit | Capacity races, private warnings, role compatibility, precise time boundaries, evidence quality and corrections. ERP-only scenarios are outside this release. |
| Campus research reports | Validate actual coordinator and teacher practices before making claims about an institution. No assumed entitlement to on-duty attendance. |
| IIT Hyderabad 2026–27 platform specification | Segment-aware enrollment, mixed-branch teams, invitation acceptance, per-round verification and named setup windows. The proposed approval chain and ERP mode do not govern this build. |

The [academic handbook, §3.4.1](https://es.iith.ac.in/pdfs/Academic_Handbook_62nd_Senate.pdf#page=20) describes instructor-level attendance weightage and no Senate-wide minimum percentage for passing. It does not authorize this product to award attendance. The [institute timetable directory](https://iith.ac.in/academics/calendars-timetables/) and [department template](https://es.iith.ac.in/pdfs/Timetable-Template.pdf) are planning references. Confirm the applicable semester and actual class times before import, particularly evening slots.

**Validate before a real pilot.** Confirm who owns timetable updates, who may authorize gate volunteers and manual exceptions, whether instructors may see upcoming overlaps, how long evidence can be retained and how to route disputed records. Ask a coordinator, an instructor and a student to walk through the same recent event using redacted examples. Measure time to find the right class list, incorrect matches and correction delays. Do not claim impact before measurement.
