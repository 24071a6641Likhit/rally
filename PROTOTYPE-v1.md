# Rally prototype v1 · Historical brief

This brief describes the original approval-based prototype. The [current product specification](PRODUCT.md) supersedes it. Preserve this version for comparison with the running code.

## The problem to validate

A club spreadsheet can say a student registered. It rarely captures the student’s actual shift, which part of which class they missed, or who decided what happens next. In a group chat, a club announcement, a permission message and a professor’s decision can look equally authoritative. A student might miss a quiz because they misunderstood what “approved” meant.

The proposed value is one traceable record per affected session. A campus can start with one club and its students. Other clubs can keep using their current tools.

The research notes in this workspace leave important local procedures unconfirmed. Treat the following as design choices. Interview a club coordinator, a student who missed a lab and a course instructor before claiming that this is how IIT Hyderabad operates. Ask them to walk through the last real case, who decided what, how they corrected mistakes and where the official record lives. Use fictional cases in the demo.

## What each screen should help someone decide

| Screen | Main question | What appears |
| --- | --- | --- |
| Discover | What can I join? | Featured event, searchable cards, club, time, venue, format, category and availability filters. Bookmarking does not register anyone. |
| Event detail | Can I participate, and who can I join? | Requirements, seat count, precise class warnings visible to the student, open teams, private codes and team minimum. |
| My events | What am I waiting for? | Registration, duty window, team state, requested times, reviewer response, participation, outcome and correction history. |
| Timetable | What is the app checking? | Student-entered lectures, tutorials, labs, quizzes and exams. One dated entry per class. An empty timetable cannot prove the absence of conflicts. |
| Club events | Who is doing what and when? | Named roster, team readiness, responsibilities, opt-in delegation, aggregate permission states, announcements and post-event confirmation. |
| Proposals and permissions | What am I authorizing? | Event review and academic requests use separate queues. Reviewers see the overlap and supporting details. |
| Course decisions | What does the student need to do next? | Only approved sessions for that instructor, verified participation, course outcome, explanation, record acknowledgement and corrections. |

## Club data

| Stage | Fields in the demo | Visibility |
| --- | --- | --- |
| Identity | Club and organizer derived from the selected account | Club name public. Organizer identity tied to the account. |
| Public listing | Name, category, preset illustration, description, rules, contact email, date, start, end, venue | Students after publication. Use a club email. |
| Registration | Individual or team, minimum and maximum team size, person capacity | Public. Capacity includes staff in the demo. |
| Team listing | Team name, recruiting message, public or private, capacity, captain and join code | Open team names and recruiting messages are discoverable. Members see codes. |
| Roster | Account ID, student name, duty, actual required hours, team, delegation and participation | Club and relevant decision makers. No public class lists. |
| Academic request | Event, student, role, overlapping session, requested interval, explanation, status, approved interval and decision reason | Student, reviewer and applicable instructor. Club sees permission status. |
| Outcome | Course decision, explanation, record confirmation, correction and history | Student and assigned instructor. |

Next listing fields to validate are an uploaded poster with an accessible text alternative, registration cut-off, eligibility, a schedule with multiple days and shifts, and a reference to an existing event approval. Keep student IDs, personal contact details and course information off the public card.

## How the 18 steps fit together

1. **Planning and approval, steps 1–2.** The club proposes an event. The reviewer publishes, rejects or requests revisions. The demo makes approval mandatory. A real deployment should allow an authorized policy owner to mark event types exempt.
2. **Roster and conflicts, steps 3–6.** Students self-register and organizers assign duties. Use the duty interval for each person. Compare only sessions on the same date. A clash requires both `class.start < duty.end` and `class.end > duty.start`. Only the intersection is requested. No matching class means no request.
3. **Permission, steps 7–10.** Students submit directly or delegate new requests to the club. The server creates one request per registration and session. Each gets its own reason and decision. A partial approval must lie inside the requested interval. A request for changes can be revised by the student.
4. **Communication, steps 11–12.** An approved interval is visible in the assigned instructor’s inbox. The demo sends in-app notices. A production rollout needs a second delivery channel for users who never return, plus delivery failure and acknowledgement tracking.
5. **Participation, steps 13–14.** The organizer manually ends the demo event after outstanding reviews are cleared, then marks each eligible person present or absent. An unverified participant cannot receive an outcome. A recorded no-show allows only no adjustment in this demo.
6. **Course outcome and correction, steps 15–18.** The instructor can grant attendance, exclude a session, authorize absence, offer a make-up or leave the record unchanged. The UI distinguishes the decision from confirmation that an external record was updated. A correction reopens the decision and preserves earlier entries.

## Team formation rules

- Individual registration uses one place. Team events offer open recruitment or private invitation. Joining a team also registers the student in the same transaction.
- A team below minimum is forming. Each actual member consumes one place. The server checks both the event and team limits. There is no reservation for absent teammates.
- A student cannot join twice. A captain can leave before submitting a request. The earliest remaining member becomes captain. An empty team is removed.
- A team cannot shrink below minimum if that would invalidate another member’s permission request. A submitted request also locks the student’s registration and duty hours. A production version needs an audited withdrawal and re-review path.
- When too few places remain to form another team, the demo can strand an incomplete team. Prioritize expiry, release and waitlist rules before expanding to more types of events.

## Engineering choices and limits

A single Node service keeps seat assignment, team membership, request creation, audit entries and notifications within a single transaction. SQLite avoids an external dependency in the hackathon demo. A replicated service with sustained concurrent writes should use PostgreSQL with transactional capacity checks and targeted indexes. Replace whole-state polling with incremental updates and paginated queues as rosters grow.

The demo deliberately uses one instructor, one reviewer and a short list of student accounts. It assumes same-day IST intervals and manual event progression. It has no campus SSO, official timetable import, external notification service, anti-spam controls, automated retention schedule, identity-verified check-in or ERP integration. Public and private team visibility is demonstrated within selectable accounts. It offers no protection against someone choosing another account.

Measure the workflow with a pilot. Track the number of sessions submitted, the number resolved before the event, instructor notifications acknowledged, corrections requested, and time from participation confirmation to course decision. Do not claim institutional uptake or time savings without measuring them.
