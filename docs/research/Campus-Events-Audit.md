# Campus Events • Loopholes and edge-case review

**30 December 2026 · Review of design v1 · College-internal B.Tech events**

**Recommendation.** Keep the four separate decisions for registration, advance permission, verified presence and academic recognition. Add two safeguards before treating attendance as official. First, establish which stretches of time the evidence actually supports. Second, make each academic decision reversible when the evidence, timetable or enrollment changes. Pilot in instructor-review mode and keep ERP writes disabled until reconciliation is proven.

This review covers the full 12-section design, all 30 original acceptance scenarios, all eight walkthrough pages and the Python reference rules. The register contains **153 scenario checks in 13 areas**. These include concrete mismatches, helper assumptions, undecided rules and additional safeguards. Some checks strengthen an existing safeguard by asking what happens when two processes interact. The design is a proposal. No production application, student records, scanners or ERP were tested. No recommendation is a claim about IIT Hyderabad policy.

## Start here

| What to address first | Why it matters | Proposed decision | Find |
|---|---|---|---|
| Missed round warning | Identical commitments give different answers depending on how the caller supplies them. | Read a stable snapshot of outside commitments once per evaluation. | D13, X19 |
| Repeated checkpoint labels | One mid-check can satisfy two required checks. | Give every checkpoint occurrence its own ID. | G01, X04 |
| Prep deadline earlier than registration | A team can register on time and still be unable to request setup. | Publish both deadlines together and provisionally accept named requests before roster freeze. | E01, X15 |
| Full-team swap | The preview helper rejects the very team that needs a conditional swap. | Bind preview and acceptance to the outgoing seat and entry version. | C06, X01 |
| Several members at risk | Individual alerts understate joint risk. | Evaluate the minimum over each interval using distinct eligible people. | D03, X03 |
| Incompatible roles in one event | A competitor assigned to a second venue is invisible to the event-only check. | Compare role commitments and maintain an explicit compatibility rule. | D05, X02 |
| Physical handoff | A check-in at B does not establish when someone left A. | Use the handoff to close occupancy. Derive credit from independently supported presence. | G05, X10 |
| Unverified reporting and simultaneous activity | A QR timestamp or two parallel logins cannot by themselves support continuous duty. | Verify each source and resolve contradictions before union. | E07, G02–G04, H01 |
| Boundary between two classes | Forty real minutes can qualify two one-hour classes. | Display verified minutes and candidate meetings separately. Require a written award rule. | I01, X11 |
| Changed or deleted academic records | Querying only current meetings leaves old OD marks behind. | Reconcile the previous and current decision sets, including deleted meetings. | I06, I12, K06–K09 |

## What the checks mean

| Classification | Count | Interpretation |
|---|---:|---|
| Mismatch | 6 | A concrete example exposes a missing calculation, behavior mismatch or timing inconsistency. |
| Boundary | 4 | The helper assumes validation or context that the caller must supply. |
| Policy | 33 | Several defensible outcomes exist. The college must choose and publish one. |
| Gap | 110 | A new scenario or additional control for a workflow already described in v1. |

**P0** means resolve before enabling the affected feature for live decisions. It applies to the specific capability, so an ERP-only concern need not delay an instructor-only pilot. **P1** means cover in the pilot design and exercises, with a visible manual path while incomplete. **P2** means an operational improvement or less common case to handle as the feature expands. Priorities reflect impact and reversibility, rather than measured incident rates. The suggested owners are roles for a college implementation.

## Scenario index

| Area | Checks | P0 | P1 | P2 |
|---|---:|---:|---:|---:|
| [A · Accounts and delegated authority](#a-accounts-and-delegated-authority) | 9 | 3 | 5 | 1 |
| [B · Event publication and scheduling](#b-event-publication-and-scheduling) | 10 | 1 | 8 | 1 |
| [C · Registration, membership and capacity](#c-registration-membership-and-capacity) | 12 | 3 | 8 | 1 |
| [D · Conflicts, privacy and acknowledgement](#d-conflicts-privacy-and-acknowledgement) | 15 | 4 | 10 | 1 |
| [E · Permission, reporting and prep](#e-permission-reporting-and-prep) | 14 | 3 | 11 | 0 |
| [F · Selection, finalist rosters and results](#f-selection-finalist-rosters-and-results) | 10 | 3 | 6 | 1 |
| [G · On-site verification and physical presence](#g-on-site-verification-and-physical-presence) | 14 | 6 | 8 | 0 |
| [H · Online, hybrid and asynchronous evidence](#h-online-hybrid-and-asynchronous-evidence) | 8 | 1 | 6 | 1 |
| [I · Meeting matching and academic policy](#i-meeting-matching-and-academic-policy) | 17 | 7 | 10 | 0 |
| [J · Locking, corrections and appeals](#j-locking-corrections-and-appeals) | 10 | 3 | 6 | 1 |
| [K · Proofs, instructor digests and ERP delivery](#k-proofs-instructor-digests-and-erp-delivery) | 12 | 5 | 7 | 0 |
| [L · Data boundaries, privacy and student support](#l-data-boundaries-privacy-and-student-support) | 10 | 1 | 8 | 1 |
| [M · Data integrity, operations and recovery](#m-data-integrity-operations-and-recovery) | 12 | 6 | 5 | 1 |
| **Total** | **153** | **46** | **98** | **9** |

### What v1 already handles

Keep the existing explicit invite acceptance, one accepted entry per event, role-specific warning projections, progressive rosters, half-open time ranges, lack of automatic prep time, named setup scans, per-source clipping, interval union, independent faculty review, immutable amendments, and distinction between ERP submission and acknowledgement. The remaining work is mostly in *how these guarantees compose*.

For example, the original acceptance cases 04 and 05 cover a last-seat race and a late request separately. They do not settle a request that starts on time but waits for a seat lock until after close. Case 18 covers physical exclusivity, while the lost travel minutes remain unresolved. Cases 24 and 28 cover interval merging and proof revocation, while a deleted timetable meeting needs its own reconciliation path.

## Six rules worth writing into the design

### 1. Calculate the complete timeline before checking a team

For each authorized member, construct active session and duty intervals with a state, stable source ID, role and location. In a student-only comparison include pending invitations. In a leader's comparison exclude all tentative causes. Do not use an external invite to change a local flag, count or message. A pre-invite warning against a real accepted commitment remains the narrow exception explicitly requested in the brief.

For a local round, divide its timeline at each risk boundary. For each slice take the eligible student set, subtract the distinct members with a relevant risk, and compare the remainder with the required size. Avoid subtracting the same person twice. Never convert risk into an absence. Recalculate actual quorum separately using verified presence. A leader may receive a local round warning such as “Several members may be unavailable. The team could fall below three.” Do not expose outside events or exact boundaries. If inferring simultaneous risk is itself disallowed, use conservative round-wide wording. Even a binary pre-invite warning discloses availability. Ask the college to explicitly approve that tradeoff.

### 2. Distinguish admission, occupancy and supported minutes

A person can be authorized to enter, have an open administrative stay and still have zero academically supported minutes. Keep separate visit, evidence and eligible-segment records. A role may use part of a visit. A second compatible role may use the same supported minutes without requiring a second physical stay.

Example: a verifier last observes Aditi at A at 13:00. At 13:10 she scans into B. Switching is permitted. Close the A occupancy record at 13:10, open B, and flag A's missing departure. Where evidence supports A only through 13:00, withhold 13:00–13:10 unless independently supported. If B validation fails, leave A untouched. A continuous-attendance rule may decline a second admission but must always permit a person to record an exit.

### 3. Make every approval granular and bound to a version

The minimum decision unit is person × role × session revision × authorized interval × affected meeting where applicable. Group inputs are convenient for the leader. Reviewers still decide each relevant line. Track a separate event-participation decision, authorization to be absent and final attendance outcome. A course denial can restrict one class while leaving a student's club participation intact. An undecided application is not a rejection or an approval.

A useful response to late selection is a conditional request before results, with authority becoming effective only after the named person qualifies. If there is no eligible approval route, tell the student before registration. Do not extend eligibility silently.

### 4. Compute eligible time before deciding how much a class counts

1. Select approved source revisions for this person and actual meeting. Check dated enrollment, all required grants and the activity policy. Remove unsupported stretches, departures, interruptions and contested overlaps.
2. Clip each source to its own authorization and the actual meeting. Never pair one source's time with another source's authorization.
3. Union eligible pieces. Keep exact seconds, longest contiguous segment, source provenance, whether the evidence is fragmented and any unresolved conflicts.
4. Apply the meeting's policy to produce one candidate, followed by the instructor or explicitly authorized ERP decision. Retain the basis for each award.
5. Report measured minutes, eligible meetings, approved meetings and posted marks separately. A full-slot award does not extend the underlying verified interval.

Example: 11:40–12:20 spans two one-hour lectures. With an inclusive 20-minute threshold it legitimately creates two candidates. A conservative pilot would show both to the relevant instructors and flag the cross-boundary case for review. If the institution wants proportional credit or a minimum percentage, version that rule and test it against short tutorials and labs. Do not silently impose one award or automatically issue two.

### 5. Reconcile what disappeared

Recalculate over **previously affected student–meeting keys ∪ newly affected keys**. For each key, evaluate all remaining valid evidence. This covers withdrawal, evidence correction, cancelled lectures, timetable moves and changing enrollment. If the old mark belongs to another authority or has changed externally, open a review case. If a confirmed system-owned mark needs a reversal, retain the original receipt, submit a version-aware correction and reconcile the response before freeing cap capacity. A generic retry never resolves an unknown posting outcome.

### 6. Set independent release gates

| Capability | Evidence required before live use |
|---|---|
| Registration | A full-team swap, competing accepts, close under lock, cancellation and late timetable changes preserve a valid entry and accurate capacity. |
| Conflict warnings | Authorized projections agree across list and iterator inputs. Hidden data changes cannot affect a leader's observable response unless the permitted local risk changes. A revoked leader loses access. |
| Attendance capture | Realistic gate exercise covers two mid-checks, missing exits, role overlap, simultaneous venue attempts, lost connectivity and an accessible manual path. |
| Academic proofs | Faculty can trace each minute to valid evidence. A cancelled class, corrected attendance or former instructor cannot retain inappropriate access or a stale claim. |
| ERP writes | Run in comparison-only mode first. Test lost acknowledgements, partial imports, manual marks, cap exhaustion, reversals, old backups and switching writers. Verify final marks with academic staff. |

## Full scenario register

Each row is a proposed test. The last column defines what to observe after applying the proposed control. The reference column on each section points to the original design. X identifiers link to the executable examples near the end.

## A. Accounts and delegated authority

**Design §§1–2, 10 · Student registry and academic office**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **A01** · P1 · Gap | A student changes branch during a multi-round event. | Keep one person ID. Evaluate participation eligibility at a published cutoff and route each class by the dated enrollment snapshot. | Move EE to CSE between rounds. Old decisions stay with EE, future classes follow CSE. |
| **A02** · P0 · Gap | A corrected roll number or reused college email links records to the wrong person. | Bind invites, proofs and attendance to the registrar person key. Require reviewed identity merges and retire old aliases. | Reassign an email. The new owner gets no prior invitation or evidence. |
| **A03** · P1 · Gap | A registrar sync returns an incomplete file. | Distinguish a missing row from explicit suspension. Quarantine a suspect import, use a freshness limit and queue exceptions. | Import a truncated cohort. No mass withdrawal or automatic OD follows. |
| **A04** · P1 · Policy | A student is suspended, returns from leave or graduates mid-event. | Separate future participation, event-day eligibility and historical proof access. Record effective dates and a review path. | Suspend after Round 1. Round 2 access stops and prior evidence survives. |
| **A05** · P0 · Gap | A student is also a volunteer, club officer or approver. | Compare actor and beneficiary identities across accounts, roles, delegations and group actions. Route personal rows to an independent reviewer. | A lead included in a 100-person batch cannot certify their own row. |
| **A06** · P0 · Gap | Two officials delegate to one another, or one individual fills two required approval stages. | For stages requiring independence, enforce different people. Reject delegation cycles and prohibit delegation beyond original scope or term. | A delegate cannot supply both required approvals. |
| **A07** · P1 · Gap | A club changes leadership with open requests and locked rounds. | Reassign unfinished work to a scoped successor. Preserve earlier signatures and end outgoing access, including active sessions. | The new officer can process the queue without editing prior decisions. |
| **A08** · P1 · Gap | Two clubs co-host a competition. | Designate one accountable owner per round, one attendance batch and explicit rights for partner clubs. | Two sponsors publish a shared timetable. Only one roster and proof stream exist. |
| **A09** · P2 · Gap | Year and specialization are ambiguous for a repeat student or an undeclared first-year. | Store cohort, academic standing and optional specialization separately. Route unknowns to an explicit review bucket. | An undeclared specialization never drops the student from reports. |

[Back to index](#scenario-index)

## B. Event publication and scheduling

**Design §2, §9 · Club operations and venue staff**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **B01** · P0 · Gap | A club labels a routine session as mandatory reporting several hours early. | Require approval of the reporting lead time, purpose, site and responsible supervisor. Route exceptional lead times through prep review. | Moving noon reporting to 09:00 cannot grant three hours by editing one field. |
| **B02** · P1 · Gap | A later publication changes team size, evidence rules or eligibility after students accepted. | Version substantive rules. Freeze existing terms or obtain renewed consent with a fair withdrawal and replacement window. | Raise the minimum from two to three. No existing team silently expires. |
| **B03** · P1 · Gap | Two clubs share a hall, supervisor or equipment at the same time. | Reserve exclusive resources transactionally, including teardown. Permit explicit room sharing only within usable capacity. | Concurrent hall approvals cannot both consume the final reservation. |
| **B04** · P1 · Gap | A team event fits its team cap but exceeds a room's person limit. | Enforce person, team and session capacities separately. Include duty staff and accessibility reservations. | Ten teams of four and five staff cannot use a 40-person room. |
| **B05** · P1 · Gap | One round has multiple heats, assigned batches, parallel tracks or optional sessions. | Represent required, alternative and optional sessions. Compare the assigned heat, show uncertain alternatives privately and recalculate after allocation. | A 15-minute heat does not block the whole day. |
| **B06** · P1 · Gap | A rescheduled event moves before registration closes or leaves no time for permission. | Revalidate the full schedule and all dependent deadlines before publishing a change. Offer a revised deadline or review route. | A move to yesterday fails. A valid urgent move creates a visible exception queue. |
| **B07** · P1 · Gap | Reporting falls on the previous date or a round spans a holiday and midnight. | Store complete dated instants for reporting, breaks, end and submission. Split by actual meeting and campus date. | 23:45 reporting for a 00:15 start appears on the correct date. |
| **B08** · P1 · Gap | A room changes or the format switches from offline to online after passes are issued. | Invalidate incompatible passes and evidence policies, recheck consent and update duty, clash and academic rules. | An obsolete hall pass cannot verify the replacement webinar. |
| **B09** · P1 · Policy | Weather, power loss or a venue closure interrupts a round. | Support pause, resume, relocation and cancellation with exact times. Preserve completed segments and exclude uncovered gaps. | A 45-minute closure between sessions yields no automatic coverage. |
| **B10** · P2 · Gap | A recurring workshop is edited as a series. | Give each occurrence a stable ID and independent enrollment, attendance and cancellation state. | Cancel week three. Weeks one, two and four remain intact. |

[Back to index](#scenario-index)

## C. Registration, membership and capacity

**Design §3, §10 · Registration service and club operations**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **C01** · P0 · Gap | A person-cap event fills while a confirmed flexible team expands. | Reserve the incremental person seat atomically with membership. Preserve existing seats if the extra person cannot be admitted. | One remaining person slot accepts only one of two simultaneous additions. |
| **C02** · P1 · Policy | A 1–4 team confirms with a leader alone and occupies a scarce team slot indefinitely. | Publish whether solo teams may compete. If yes, honor their place. Otherwise raise the minimum before opening. Use explicit expiry only for provisional holds. | A valid solo team is never removed merely for staying solo. |
| **C03** · P1 · Gap | Accepting a forming or waitlisted team closes all other invitations, then that team fails. | Warn about exclusivity before acceptance. Allow safe withdrawal and fresh invitations while open. Define whether waitlist membership is exclusive. | An expired team does not leave a stale accepted membership blocking re-entry. |
| **C04** · P1 · Policy | Waitlist promotion is offered seconds before the deadline. | Use expiring offers, a minimum response period, a promotion cutoff and a published ordering rule for teams that do not fit. | The final seat cannot be claimed by two offers. A skipped large team keeps its documented priority. |
| **C05** · P0 · Gap | A request begins before close but waits for a lock until after close. | Choose the authoritative admission instant. For the v1 strict rule, check current server time after locks at the final guarded transition. Serialize the close job with writes. | A 16:59:59 request admitted at 17:00:01 fails. A retry of an earlier committed request returns the original receipt. |
| **C06** · P1 · Mismatch | A full team wants a conditional replacement. The reference preview rejects it as full. X01. | Bind the proposed swap to an outgoing member and entry version. Preview the projected roster without freeing the incumbent seat. | A valid 3-for-3 swap previews successfully. A fourth ordinary admission fails. |
| **C07** · P0 · Gap | Two conditional replacements target one member, or the departing person withdraws first. | Allow one active swap per target. Recheck incumbent, candidate, leader, deadline and versions under lock. Invalidate competing swaps. | Two acceptances never displace two incumbents for one requested change. |
| **C08** · P1 · Gap | A leader removes someone just before close after they have contributed work. | Require notice, a recorded reason, an appeal route and an optional restricted late-removal period. Preserve contribution history separately. | A removed contributor retains authorship evidence and sees how to appeal. |
| **C09** · P1 · Gap | A leader becomes unreachable or is the last member to leave. | Allow a time-limited succession process with accepted-member consent and officer oversight. Dissolve empty entries and release reservations. | No orphaned team, stranded invite or leaderless active grant remains. |
| **C10** · P1 · Gap | A student accepts while the leader dissolves the team or registration is cancelled. | Treat these as competing transitions of the same version. Reconcile receipts and notify everyone affected by the winning state. | No accepted member or usable pass survives dissolution. |
| **C11** · P1 · Gap | A replacement inherits another person's equipment approval, role or submission ownership. | Keep duties, approvals, submissions and consent tied to the named person. Require fresh decisions where needed. | A new member never inherits a previous member's personal grant. |
| **C12** · P2 · Gap | A student joins the wrong team because names match, or accepts an old invitation after rejoining. | Show club, event, leader and stable team code. Issue a new invitation ID for each cycle. | An old acceptance link cannot act on a newer invitation. |

[Back to index](#scenario-index)

## D. Conflicts, privacy and acknowledgement

**Design §4 · Product, privacy and scheduling teams**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **D01** · P0 · Policy | A leader can learn someone is busy before that person has agreed to participate. | Retain the requested redacted preview only for a real seat or named swap, with a published schedule, limited reuse and an audited invitation attempt. For stricter privacy offer a campus option requiring consent before disclosure. | A pending external invitation never changes the leader response. Document that even a yes/no preview reveals availability. |
| **D02** · P0 · Gap | The leader sees why a member is busy through a second surface. | Apply the same field allowlist to exports, notification history, support tools, calendar feeds, cached responses and analytics. Keep causes inside the student's view. | Changing only the outside event name or number of causes changes none of the leader-visible fields. |
| **D03** · P1 · Mismatch | Two members of a four-person team may be away together. Each individual warning says three would remain. X03. | Calculate joint possible shortfall server-side by overlapping risk intervals, counting distinct eligible people. Expose only a local round warning. If strict policy forbids any timing inference, use a conservative round-wide warning instead. | Two coincident risks flag possible 2 of 3. Two separate risks do not imply a proven absence. |
| **D04** · P1 · Gap | Two accepted members have alternative or mutually exclusive future heats. | Label uncertain risks as possible. Do not add every alternative as a simultaneous definite absence. | One person with three alternative conflicts counts once. |
| **D05** · P1 · Mismatch | A volunteer is assigned to registration while also competing elsewhere within the same event. X02. | Compare distinct work assignments and sessions even under one event ID. Suppress only explicitly compatible co-located roles. | Compatible setup plus reporting is allowed. Concurrent work at two sites is flagged. |
| **D06** · P1 · Gap | A single session has both an accepted commitment and a pending invite through another entry. | Key source commitments by membership or role, session and revision. Aggregate after access filtering so tentative facts cannot overwrite confirmed facts. | Declining one invitation cannot erase an accepted obligation. |
| **D07** · P1 · Gap | Two sessions touch at noon at opposite ends of campus. X17. | Show a separate travel advisory using a venue transition allowance. Keep it out of academic minutes and external-event details. | No overlap warning for touching endpoints. Show an impractical transfer warning where applicable. |
| **D08** · P1 · Gap | A withdrawn or newly eliminated student remains in a delayed conflict projection. | Check current eligibility on reads and delivery. Version jobs and suppress stale facts even when rebuilding a large cohort. | An old scheduling job cannot resurrect a cleared warning. |
| **D09** · P0 · Gap | A new flag arrives while the leader is inviting another person, or a warning is acknowledged in a different context. | Bind acknowledgement to actor, entry, candidate, action, visible revision and expiry. Recheck on commit without exposing hidden revisions. | A previous acknowledgement never authorizes a different invite. |
| **D10** · P1 · Policy | Student acknowledges a warning, then a mandatory exam or required attendance policy applies. | Separate advisory scheduling from actual hard constraints. Keep exam details private and give a clear academic escalation route. | An acknowledgement cannot waive an exam rule or create leave. |
| **D11** · P1 · Gap | The other event is private or its shortlist is under embargo. | Publish eligibility and notifications atomically. Keep draft outcomes outside all participant-facing calculations until release. | A hidden result cannot be inferred from a premature change of severity. |
| **D12** · P2 · Gap | Frequent reschedules create contradictory alerts or alert fatigue. | Coalesce by audience and current round, retain an in-app action list, and distinguish unresolved, changed and cleared states. | Several rapid edits leave one current actionable warning and a private history. |
| **D13** · P0 · Mismatch | Round 2 alone overlaps, but the helper consumes the outside-events iterator on Round 1. X19. | Materialize authorized commitments once before nested comparisons, or query the full interval join. Add tests with iterators as well as lists. | With identical data, list and iterator both flag Round 2 and return the same redacted response. |
| **D14** · P1 · Gap | An invitational clash switches from tentative to conditional to confirmed without a timing change. | Compare the proposed post-acceptance state as well as interval endpoints. Update the student view at each transition. Only send a leader refresh for a changed permitted projection. | Acceptance cannot reuse a tentative acknowledgement as a confirmed one. No external severity leaks to leaders. |
| **D15** · P1 · Gap | Two identical event titles and repeated heats produce ambiguous personal warnings. | Add the authorized student's local session labels, dates and scoped links to the self view. Keep foreign references out of team responses. | The student can distinguish the two events. The team still sees only its own rounds. |

[Back to index](#scenario-index)

## E. Permission, reporting and prep

**Design §5, §9 · Faculty advisor and academic office**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **E01** · P0 · Mismatch | Prep closes seven hours before registration in the walkthrough. X15. | Calculate permission feasibility at publication. Show the earlier effective cutoff, allow provisional prep for named consenting members or open a supervised late route. Revalidate at roster freeze. | A team joining at 15:00 on 16 Feb sees the real option for 10:00 on 18 Feb. It never sees a false promise. |
| **E02** · P1 · Gap | A finalist learns of selection too late for mandatory academic approval. | Allow conditional applications before results, activated only by selection. Provide expedited review without granting approval by silence. | A rejected finalist request does not suppress the right to compete unless participation clearance is mandatory. |
| **E03** · P1 · Policy | A branch HoD approves, a course instructor declines and another has not responded. | Define a per-meeting table of required, advisory and veto decisions. Store final status for each line, including pending and expired. | Approval for course A never overrides course B's refusal. |
| **E04** · P0 · Gap | An ordinary permission is reused for setup, a different venue or another student. | Require exact person, purpose, role, session revision, approved bounds and meeting scope when deriving academic coverage. | A noon permit produces no 10:00 setup entitlement. |
| **E05** · P1 · Gap | An approved meeting moves, is split or gains a substitute lecturer. | Re-evaluate affected permission lines on timetable and enrollment changes as well as event edits. Preserve the old record. | A new 11:00 lab is never covered by a grant for a cancelled lecture automatically. |
| **E06** · P1 · Policy | Reporting at 11:30:01 loses all early eligibility under the strict default. X06. | Publish second-level semantics. Support witnessed on-time arrival in queues, with an explicit review route. A tolerance, if adopted, credits only verified minutes. | Distinguish arrival at 11:30 with delayed processing from genuine late arrival. Apply the same rule at every gate. |
| **E07** · P0 · Boundary | A scan hours early activates a time window if external gate validation is omitted. X07. | Require a validated gate record and evidence of sustained presence at activation. Reject implausibly early input or hold it for review. | A 08:30 visit cannot activate 11:30 reporting after the student has left. |
| **E08** · P1 · Gap | A student activates setup at 10:00, leaves, and comes back for the event. | Intersect the grant with verified stays and interruptions. Define whether re-entry needs fresh activation. | 10:00–10:10 plus 11:50–12:00 yields at most 20 minutes, never two hours. |
| **E09** · P1 · Gap | A leader requests prep for everyone although only one person needs the equipment. | Require a named task, individual consent, bounded responsibility, supervisor and site capacity. Review unusual bulk requests. | Five approved names and two verified workers produce evidence only for those two. |
| **E10** · P1 · Policy | An organizer needs travel, external competition duty or teardown after the event. | Model distinct bounded shifts only if the institute permits them. Require appropriate evidence and an independent approver. No automatic travel buffer. | A transport itinerary alone never extends participant attendance. |
| **E11** · P1 · Gap | An approved duty is revoked during a session or after an appeal. | Record the effective time and prior decision. Distinguish prospective revocation from a correction of invalid evidence. | A noon revocation does not silently remove an independently approved earlier hour. |
| **E12** · P1 · Policy | A leader receives private reasons through a group permission result. | Show only operational readiness for the named shift. Keep course, medical, disciplinary and personal reasons within the authorized decision process. | The leader cannot tell a timetable problem from confidential refusal details. |
| **E13** · P1 · Policy | Optional reporting exists, but students do not know if it counts or triggers a conflict. | Model optional arrival, mandatory reporting and authorized early duty separately. Require a published academic basis for optional arrival to count. | Choosing an optional social check-in cannot automatically extend class coverage. |
| **E14** · P1 · Gap | A group prep request is pending when a named member leaves or withdraws consent. | Invalidate only the affected line, recheck whether the stated task remains viable, and flag any affected minimum staff count. | A remaining member retains their legitimate approval. The withdrawn person has no future duty activation. |

[Back to index](#scenario-index)

## F. Selection, finalist rosters and results

**Design §6 · Competition coordinators**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **F01** · P0 · Boundary | A list of entry IDs from Round 1 is accidentally reused to admit students to Round 3. X08. | Bind the signed-off result set to the event, exact predecessor, target round, prior roster and published version. Validate the entire chain. | A valid shortlist for Round 2 has no authority over Round 3. |
| **F02** · P0 · Boundary | A shortlisted team loses a member and the helper still returns the remaining students. X09. | Represent eligibility and a size-review hold separately. The scanner and progression services must enforce the recorded decision. | Two remaining students get no silent exception to a three-person minimum. |
| **F03** · P0 · Boundary | A bad import assigns one student to two frozen entries. The set hides the error. X16. | Validate unique membership before expansion. Preserve entry-to-student lineage and quarantine conflicts. | Two conflicting rows produce an incident rather than one apparently valid roster row. |
| **F04** · P1 · Policy | A student missed Round 1 but their team advanced. | Publish whether individual participation, submission or a named substitute is required. Enforce separately from team selection and academic attendance. | The missing member appears in Round 2 only if the announced advancement rule permits it. |
| **F05** · P1 · Gap | A coordinator publishes a partial shortlist or imports an ID from a different event. | Validate source roster, duplicate IDs, row count, eligibility and completeness. Use an explicit Pending state for unreleased results. | Omission is never interpreted as elimination unless the release is explicitly complete. |
| **F06** · P1 · Policy | Ties, appeals, reserves and disqualifications change the last qualifying place. | Define tie-break, a reserve order, an appeal deadline and whether the next roster is provisional. | Promoting a reserve revokes the displaced pass and updates notifications exactly once. |
| **F07** · P1 · Gap | An earlier result is overturned after two later rounds have run. | Track dependent rounds, awards, certificates, permissions and academic evidence. Hold disputed outcomes and decide retroactivity explicitly. | Later results do not disappear. Affected people have a recorded decision and appeal route. |
| **F08** · P1 · Gap | A round is bypassed, merged, rerun or replaced with a wildcard round. | Use an explicit progression graph or reject unsupported formats. Assign each attempt its own identity and route. | A cancelled round never grants universal access to the next one. |
| **F09** · P1 · Policy | Workshops, expos and team contests have different progression rules. | Support completion-only, explicit all-advance, judged team and individually selected tracks as declared formats. Keep each later admission explicit. | A workshop can end without a shortlist. A team shortlist does not accidentally promote all members into an individual final. |
| **F10** · P2 · Gap | A schedule edit changes round numbers after passes are issued. | Use stable IDs and dated display ordinals in audit history. Refresh human-facing labels. | An old Round 2 pass cannot open a new Round 2 using a different ID. |

[Back to index](#scenario-index)

## G. On-site verification and physical presence

**Design §6, §10 · Event operations and attendance service**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **G01** · P0 · Mismatch | Two mid-checks share the label mid. A set treats one scan as satisfying both. X04–X05. | Use a distinct checkpoint occurrence ID, session, time range, sequence and per-person redemption. Disallow duplicate definitions. | One of two required mid-checks always yields Partial even when both display the same label. |
| **G02** · P0 · Gap | A student is seen at endpoints but leaves during a long gap. | Define a maximum supportable gap by session type, required breaks, exits and independent observations. Hold unsupported stretches for review. | A morning and evening scan cannot certify an unsupervised eight-hour interval. |
| **G03** · P0 · Gap | A remote person receives a valid rotating challenge or borrows a pass. | Treat self-scan as a claim. Require supervised identity confirmation or equivalent independent evidence for academic use and offer a staffed alternative. | An uncorroborated self-scan may log participation but cannot create a verified duration. |
| **G04** · P0 · Gap | Friends verify each other or an entire team is marked manually by one operator. | Separate verifier assignments from beneficiaries. Require independent review for exceptions, reciprocal verification and unusual batch patterns. Avoid automatic accusations. | A manual bulk correction requires person-level reasons and a second independent decision. |
| **G05** · P0 · Gap | People walk between halls. A handoff closes A at the time of arrival at B. X10. | Treat the forced closure as an occupancy boundary only. Cap A's academic evidence at its last supported departure or observation. Leave unknown travel time uncredited. | Last supported A at 13:00 and B admission at 13:10 do not add ten minutes to A. |
| **G06** · P1 · Gap | A person exits and returns several times during one session. | Use visit IDs and paired scan occurrences with separate replay protection. Retain gaps and apply the session's continuity policy. | Two valid visits remain two intervals. Retrying one exit adds no visit. |
| **G07** · P1 · Gap | A participant forgets to check out and is blocked the next morning. | Expire the operational lock through a bounded, auditable stale-stay process. Mark the unknown ending unresolved for academic review. | Yesterday's open stay neither blocks the student indefinitely nor earns overnight credit. |
| **G08** · P0 · Gap | Offline evidence from two venues overlaps when devices reconnect. | Quarantine both contested segments, reconcile with independent evidence and preserve device, verifier and receipt times. Do not pick the first upload automatically. | Reversing upload order yields the same unresolved case and zero automatic contested minutes. |
| **G09** · P1 · Gap | A delayed exit arrives after a newer check-in or two scans share one timestamp. | Match the exact visit, enforce monotonic transitions and handle zero-duration attempts explicitly. | An old exit never closes a new stay. A zero-length stay earns zero seconds. |
| **G10** · P1 · Policy | One person leaves for the restroom, a medical need or a sanctioned break. | Separate eligibility to continue from supported academic duration. Provide a confidential, time-bounded interruption decision. | A private medical reason is hidden from teammates. Unverified time stays out of OD. |
| **G11** · P1 · Gap | The scanner fails, the phone is dead, or the student lacks a smartphone. | Provide a staffed equivalent using minimal identity data, timed records, a receipt and later independent reconciliation. | A verified manual record follows the same threshold and review as a digital record. |
| **G12** · P1 · Gap | A short round accepts a single pass, then other services interpret Present as full duration. X18. | Display participation status separately from supported academic seconds. Require a verified exit or supervised individual closure for duration. | One scan can yield Present and zero academic minutes at the same time. |
| **G13** · P1 · Gap | Physical occupancy shows the student in one room while their role requires another room within the same building. | Track location at the granularity of supervised zones and compatible roles. Record a transfer when zones are incompatible. | One building ID cannot justify simultaneous duty in separate laboratories. |
| **G14** · P1 · Policy | The team is briefly below minimum, then a member arrives late or someone departs again. | Record distinct deficiency episodes. Bind any waiver to the round, members, allowed minimum and expiry. Reassess material changes. | A waiver allowing two of three to continue does not allow one of three later. |

[Back to index](#scenario-index)

## H. Online, hybrid and asynchronous evidence

**Design §§2, 6, 8 · Learning-platform and event teams**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **H01** · P0 · Gap | A student appears online while competing physically or attending a second mandatory live session. | Define compatible task types. Hold simultaneous active obligations for review before merging. Time union prevents double counting but cannot prove simultaneous participation. | An active viva plus physical competition is reviewed. Compatible verified activity can be merged. |
| **H02** · P1 · Gap | The live platform supplies only a login, idle connection or missing logout. | Use supported connection intervals and session-specific engagement evidence. Limit unsupported tails and allow accessibility alternatives. | Joining once and disconnecting cannot earn the whole workshop. |
| **H03** · P1 · Gap | A user reconnects from another device or joins through a nickname. | Resolve a verified institutional account. Union duplicate connections, deduct gaps and quarantine ambiguous identities. | Two devices produce one timeline. A display name alone grants zero credit. |
| **H04** · P1 · Gap | A submission is made by the leader, a shared repository or an automated account. | Separate team deliverable, author record, verified individual completion and duration. Permit reviewed alternatives for contributions. | A team submission may advance the entry without marking every person present. |
| **H05** · P1 · Gap | An asynchronous task has a multi-day opening period and a mandatory ten-minute viva. | Separate the due date from a timed required session and store its evidence independently. | Only the scheduled viva can create timed conflicts or eligible live minutes. |
| **H06** · P1 · Policy | A timed online exam can start at any point in a four-hour window. | Offer an assigned or reserved attempt interval. Display uncertainty until chosen. Use actual proctored time for academic review if eligible. | A 45-minute attempt does not become a four-hour absence. |
| **H07** · P1 · Gap | A provider sends duplicate records, late revisions or an outage report after lock. | Track provider record ID, revision and event time. Reconcile a changed record through a correction case. | A withdrawn provider record never silently remains the sole basis for OD. |
| **H08** · P2 · Policy | A submission is late because the platform failed, or a judge allows a resubmission. | Record the exception and governing deadline separately from activity time. | An extension changes submission eligibility without inventing lecture coverage. |

[Back to index](#scenario-index)

## I. Meeting matching and academic policy

**Design §8, §9 · Academic office and instructors**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **I01** · P0 · Policy | 11:40–12:20 overlaps two lectures by 20 minutes each. X11. | Keep both as candidates under the stated threshold. Decide whether to allow both full-slot awards, record minutes, or require review when short evidence spans several meetings. | Show 40 verified minutes, two eligible meetings and separate decisions. Never report 120 verified minutes. |
| **I02** · P1 · Policy | Two ten-minute visits trigger one 20-minute threshold. X12. | Choose cumulative or contiguous policy per meeting type. Store total, longest continuous span and fragmentation count. | Two 10-minute visits pass cumulative 20 and fail continuous 20. |
| **I03** · P1 · Policy | A 15-minute tutorial cannot meet a 20-minute rule, while a three-hour lab can qualify after 20 minutes. | Use explicit rules by meeting type and length, with minimum minutes or required fraction. Reject impossible configurations. | A short tutorial has a reachable deliberate rule. A lab follows its own threshold. |
| **I04** · P0 · Gap | A timetable feed changes meeting IDs or duplicates a cross-listed lecture. | Map stable academic occurrence IDs to section aliases and ERP targets. Hold ambiguous mappings before posting. | Two codes for one physical class yield one cap charge and the authorized academic outcomes. |
| **I05** · P0 · Gap | Two different enrolled classes appear simultaneously. | Identify an actual timetable conflict separately from aliasing. Require the academic office to resolve mutually exclusive marks. | The same verified hour does not generate two automatic competing marks. |
| **I06** · P0 · Gap | A cancelled or moved lecture disappears from the current query. The old OD survives. | Reconcile the union of old affected decisions and new affected meetings, including tombstones and both dates. Preserve unrelated sources. | Move Monday's meeting to Tuesday. Reassess Monday's mark even if Monday now has no meetings. |
| **I07** · P0 · Gap | A course is dropped, backdated or transferred to a different section after approval. | Evaluate effective attendance eligibility on the original date. Recheck current access rights separately and issue corrections to the authorized recipient. | A dropped student leaves future digests without losing valid prior decisions. |
| **I08** · P1 · Policy | The class ends early, is cancelled at the door or becomes asynchronous. | Give authorized actual meeting records precedence over plans. Recalculate or hold disputed duration. | A cancelled lecture produces zero eligible academic minutes despite an active event. |
| **I09** · P1 · Policy | The overlap is with a quiz, end-semester exam, compulsory lab or graded presentation. | Record assessment type, its attendance policy and a separate makeup decision. Require explicit course authority for exceptions. | An OD decision never awards marks, waives assessment or promises a makeup. |
| **I10** · P0 · Gap | An instructor marks a student physically present during an event claim. | Preserve both sources, flag contradictions without assuming wrongdoing and freeze the disputed posting. | The original academic mark survives until an authorized reconciliation. |
| **I11** · P1 · Policy | A student attends part of class, then departs for duty. | Define the meaning of Present, partial leave and OD in attendance percentages and course requirements. Support evidence segments alongside a single final disposition. | One class contributes at most its intended weight to the attendance calculation. |
| **I12** · P0 · Gap | A revised attendance batch removes one of two sources that met the threshold together. X13. | Recalculate from remaining approved intervals and grants, including cases where the old candidate becomes ineligible. Notify affected instructors. | Two ten-minute sources qualify together. Removing one triggers correction and preserves the other ten minutes. |
| **I13** · P1 · Policy | An overnight session crosses a term boundary or a makeup class is taught in the next term. | Attribute caps to the term owning the meeting, with explicit handling for exceptional mappings. | A class from the previous term does not silently consume the new semester's allowance. |
| **I14** · P1 · Gap | A class is taught by several faculty or a temporary substitute. | Define who may view, recommend and make the binding decision. Use version checks on concurrent decisions. | Two contradictory instructor decisions cannot silently overwrite one another. |
| **I15** · P1 · Policy | A policy changes while approvals or appeals are pending. | Bind each meeting to a policy version and effective date. Make retroactivity an explicit, reviewed recalculation. | Changing 20 minutes to 30 cannot silently invalidate prior decisions. |
| **I16** · P1 · Policy | An event is eligible for a participation certificate but the course excludes event-based attendance. | Record event recognition, duty eligibility and instructor decision independently. Explain the restriction before registration. | A student gets a valid event proof without an ineligible automatic course claim. |
| **I17** · P1 · Gap | A registrar lookup returns no courses and the system cannot distinguish a free day from missing data. | Record the scope and completeness of each timetable import. Route missing mappings to a named queue, with a student correction option. | A genuinely free day requires no instructor action. An incomplete feed stays visible as unresolved. |

[Back to index](#scenario-index)

## J. Locking, corrections and appeals

**Design §7 · Club lead, advisor and independent reviewer**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **J01** · P0 · Gap | A late scan, volunteer correction or eligibility update races with batch locking. | Lock an exact input version with a cutoff for pending imports. Reject a stale lock. Route later evidence into a linked amendment. | An accepted scan appears in the locked version or a visible late-evidence case, never nowhere. |
| **J02** · P1 · Gap | A multi-session round spans several days. | Close each session separately and lock the round after its last required session, or explicitly allow independent partial batches. | A Monday closure cannot mark Wednesday's students absent. |
| **J03** · P0 · Gap | Faculty returns a batch, but an older approval request is still open. | Bind every decision to an immutable manifest, version and expected stage. Invalidate prior review actions upon return or supersession. | An approval for version 1 cannot publish version 2. |
| **J04** · P1 · Gap | One disputed record delays the rest of the club's attendance. | Allow independently approved subsets with explicit held rows and follow-up ownership. Preserve the parent roster and totals. | Ninety-nine undisputed students can progress while one has an open case. |
| **J05** · P1 · Gap | A correction suspends a student's only proof before replacement review finishes. | Show Under review with a case ID, reason category and deadlines. Preserve trusted unaffected coverage and provide an appeal receipt. | A student can distinguish pending correction from denial before a grade deadline. |
| **J06** · P1 · Policy | A dispute concerns the club lead who would normally resolve it. | Send the case to an independent reviewer. Define evidence access, deadlines, escalation and an appeal route outside the club. | A reviewer cannot finally decide a complaint about their own conduct. |
| **J07** · P0 · Gap | Two correction branches supersede the same locked batch. | Permit one active approved successor. Rebase or explicitly reconcile a competing amendment against the winning revision. | Approving two amendments in opposite order does not discard a previously accepted fix. |
| **J08** · P1 · Gap | Staff discover fabricated attendance affecting a whole batch. | Temporarily hold affected outputs, preserve the evidence and identify the precise affected rows. Require independent findings before revocation. | Cleared students recover their outputs. Disputed records keep case history. |
| **J09** · P1 · Policy | A decision arrives after an instructor's attendance or grade portal has closed. | Support a formal late-correction path with notification receipt and academic-office follow-up. Keep final marks unchanged until accepted. | A successful appeal is traceable beyond the club review screen. |
| **J10** · P2 · Gap | The designated reviewer is away and the lock deadline passes. | Schedule a named alternate, escalation clock and visible overdue queue. Check the alternate's scope and independence. | A missed deadline neither approves by default nor leaves work unassigned. |

[Back to index](#scenario-index)

## K. Proofs, instructor digests and ERP delivery

**Design §8 · Academic office and integration team**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **K01** · P0 · Gap | The participation proof is presented as approval for all missed classes. | Use an explicit proof type, verified dates and intervals, decision authority and separate course status. Never put course grades on a general proof. | A valid participation proof can coexist with a declined course decision. |
| **K02** · P1 · Gap | An instructor's proof link reveals the student's unrelated rounds or duties. | Use a scoped evidence view containing only relevant intersections and provenance. Keep the student's complete PDF private. | The 11:00 instructor sees their authorized evidence without other classes or full-day movements. |
| **K03** · P1 · Gap | A printed document is validly signed but later revoked, or verification is offline. | Show current status, issue revision, superseding reference when authorized and last checked time. Treat unavailable status as unknown. | A revoked PDF never becomes current just because its original signature validates. |
| **K04** · P1 · Gap | An instructor digest already went out when a second event changes the total. | Deduplicate by instructor, section, meeting and decision revision. Issue a clearly identified update with a correction trail. | Two approved events produce one current candidate and a traceable correction. |
| **K05** · P1 · Gap | The instructor changes after an email was sent or a digest bounces. | Keep email content generic. Recheck live scope on opening. Track undelivered notices and assign a replacement recipient. | A former instructor cannot open a stale link. An active instructor receives the pending record. |
| **K06** · P0 · Gap | An ERP write times out and a newer correction arrives before its receipt. | Serialize desired state per student and meeting. Query the external result, match receipts to revisions and reconcile to latest intent. | A delayed success for a revoked revision never changes current status back to granted. |
| **K07** · P0 · Gap | A reversal removes a mark created by an instructor or another OD programme. | Store the exact originating operation, external version and prior state. Reverse only marks owned by this system and still unchanged. | A changed third-party mark goes to manual review. It is never erased automatically. |
| **K08** · P0 · Policy | The last semester cap unit is consumed by a later class approved first. | Choose approval order or meeting order with a settlement period. Record reservations and an appeal policy for late approvals. Include outside OD usage if the cap is institution-wide. | Reversed approval order has a documented result. A correction releases a unit only after reconciliation. |
| **K09** · P0 · Gap | Two delivery methods operate at once during ERP rollout or an outage. | Assign one active writer per course, term and effective period. Reconcile pending manual imports before switching modes. | An imported spreadsheet and a restored connection cannot both issue a new credit for one class. |
| **K10** · P1 · Gap | A batch import succeeds only for some students. | Keep row-level receipts, count sent, applied, rejected and unknown rows and resubmit only reconciled failures. | A 98-of-100 import does not grant the missing two locally or duplicate the other 98. |
| **K11** · P1 · Policy | The ERP lacks safe update, readback or a distinct OD code. | Keep the integration advisory, require manual reconciliation and publish the official code mapping and denominator effect. | A missing OD code never silently becomes Present or an unexplained absence. |
| **K12** · P1 · Gap | Campus connectivity returns after a long outage with an expired term or stale enrollment data. | Refresh grants, teaching scope, term status, policy, existing marks and pending corrections before sending queued work. | A replay cannot post into a closed term or overwrite a manual correction. |

[Back to index](#scenario-index)

## L. Data boundaries, privacy and student support

**Design §§1, 4, 8, 10 · Privacy lead and student services**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **L01** · P0 · Gap | A staff member can switch among coordinator, teacher and student views. | Evaluate the active task, current relationship, field set and institution for each operation. Keep personal and staff projections separate. | A coordinator who also teaches a section sees academic data only in the authorized teaching context. |
| **L02** · P1 · Gap | A shared phone, campus computer or scanner retains an earlier student's information. | Clear sensitive local views on logout, role change and idle timeout. Minimize offline personal data and restrict device assignments. | The next scanner operator sees no prior roster or personal warning. |
| **L03** · P1 · Gap | A student receives repeated unwanted invitations, including after declining. | Offer cooldowns, block and report controls, a protected opt-out and an alternate staff-mediated process. Avoid exposing the reason to the inviter. | A blocked student gets no repeated alerts and the inviter sees no private explanation. |
| **L04** · P1 · Gap | A public leaderboard reveals registration, elimination or absence to others. | Separate consent and authority for publicity from attendance processing. Use team display names and limit individual publication. | Choosing private visibility does not block attendance or proof delivery. |
| **L05** · P1 · Gap | A small branch report or analytics filter identifies a single student. | Separate operational access from aggregate analytics. Limit small groups and combinations where reidentification is plausible. | A one-person specialization cannot be isolated by an unauthorized summary view. |
| **L06** · P1 · Gap | A student uploads sensitive evidence or medical information to justify an exception. | Use minimal reason categories, a restricted evidence channel, an access log and a disposal schedule. Exclude raw attachments from routine digests. | A club sees only the operational resolution of a private case. |
| **L07** · P1 · Policy | A first-year student is under 18, or a student needs a special participation arrangement. | Have the institution define applicable authorization, notice and accommodation rules by activity. Store only necessary clearances. | A restricted activity can require additional clearance without revealing personal background to teammates. |
| **L08** · P1 · Policy | An immutable audit trail conflicts with a correction, retention expiry or a record hold. | Separate minimal accountability metadata from private attachments. Set retention, restricted hold and disposal rules per data category. | An expired attachment can be removed while retaining the authorized correction history. |
| **L09** · P1 · Gap | Announcements or exports contain private free text, unsafe links or active spreadsheet content. | Use structured fields, constrained content rendering and text-safe exports. Restrict file type, size, visibility and review access. | A name or note exports as literal text and no private reason appears on public surfaces. |
| **L10** · P2 · Gap | A student loses SSO access before collecting a proof or completing an appeal. | Offer a registrar-mediated recovery route using the immutable student record and time-limited access. | A former student's case remains reachable without reactivating unrelated permissions. |

[Back to index](#scenario-index)

## M. Data integrity, operations and recovery

**Design §10, §11 · Engineering and operations**

| ID and priority | Scenario | Recommended handling | Acceptance check |
|---|---|---|---|
| **M01** · P0 · Gap | A session references the wrong parent event, or a required identity or check-in is missing. | Enforce non-null keys, finite start times, composite parent relationships and explicit state checks. Keep unresolved records in a staging area. | Invalid cross-event and incomplete rows cannot enter the authoritative ledger. |
| **M02** · P0 · Gap | One physical stay supports two compatible roles, but the schema stores a single session and a single round-level attendance role. | Separate physical visits, role assignments, session evidence and the student-round summary. Link compatible role intervals to one visit. | Meera's 10:00 setup and 11:30 reporting share a visit and retain two evidence trails. |
| **M03** · P0 · Gap | An operation is retried with a changed body or after the actor loses access. | Bind command receipts to institution, actor, operation, resource and normalized request. Reject changed inputs and recheck access before returning a prior result. | A retried acceptance returns one result. A different candidate or unauthorised viewer receives no previous private response. |
| **M04** · P0 · Gap | A registration reads the old timetable while a concurrent reschedule publishes a new version. | Revalidate all relevant schedule versions at commit. Reconcile both sides on changes and issue a retroactive warning when a legitimate change follows. | Every committed clash is either acknowledged against current facts or queued as a newly created clash. |
| **M05** · P0 · Gap | The latest job finishes first, then a cancelled or superseded job runs. | Compare aggregate versions, process removals, track consumer progress and rebuild from current facts after gaps. | Reverse the message order. The final roster, warnings and decisions are identical. |
| **M06** · P1 · Gap | Network failure occurs after the event commits but before students receive confirmation. | Give a durable in-app receipt, last known state and retry status. Distinguish unsent notification from failed registration. | A lost response does not trigger duplicate entries or force a student to guess before close. |
| **M07** · P1 · Gap | Credential, timetable, scanner or ERP service fails during a busy event. | Define a separate degraded mode for each dependency. Keep verifiable work available and hold uncertain decisions. Display freshness and escalation owner. | An ERP outage never blocks a valid scan. A missing roster never silently grants admission. |
| **M08** · P1 · Gap | A campus festival produces simultaneous registration, mass rescheduling and gate traffic. | Load-test realistic bursts, prioritize live admissions and urgent decisions, queue bulk work and monitor oldest unresolved records. | A large warning rebuild does not starve scans. Delayed projections are identified to users. |
| **M09** · P0 · Gap | A restore brings back an earlier database while the ERP and mail system retain later actions. | Restore in read-only mode, reconcile external receipts and revocations, rebuild projections and explicitly enable outbound writes after consistency checks. | A recovery drill creates no second OD or reissued revoked proof. |
| **M10** · P1 · Gap | An operator cannot tell whether the roster, scans and approved rows agree. | Reconcile each population separately and show exceptions. Compare frozen plus authorized changes with final dispositions and compare delivery intents with receipts. | Every eligible row ends in a known state. No unexplained difference is hidden by totals. |
| **M11** · P1 · Gap | Instructions require precise time but scanner clocks drift or dates are ambiguous. | Use server time for online decisions, preserve observed time and uncertainty for offline review and state the campus timezone at each cutoff. | A device's misconfigured date cannot move a student into a different lecture automatically. |
| **M12** · P2 · Gap | The interface hides important decisions behind color, inaccessible controls or a QR-only route. | Provide text labels, keyboard and screen-reader workflows, accessible confirmation and equivalent staffed actions. | A student can register, decline, verify attendance and appeal without relying on color or a personal camera. |

[Back to index](#scenario-index)

## Five end-to-end rehearsals

Use these combinations of the register rows to verify handoffs between teams. Each run uses fictional people, a dated timetable and a known initial state. Capture the student, leader, volunteer and instructor views separately, then compare them with the ledger.

1. **A replacement just before close** (C05–C07, C11, D01, E14). An EE leader proposes a CSE replacement for an ME member, then the incoming student's other event is moved. Show only the current round risk to the leader. Recheck the student's own warning on acceptance. If the swap misses the deadline, keep the old roster. If it wins, revoke only the departing person's future rights, recompute the new person's schedule and route any new leave through the correct authority. Never transfer prep approval.
2. **Three roles, one location change** (D05, G01, G05, M02). Meera volunteers from 10:00, reports as a participant at 11:30 and is assigned a scanner shift in another hall at noon. Flag the incompatible shift, assign a different scanner and verify her personal role changes. Count the 11:30–12:00 overlap once. Repeat with a missing second mid-check. The disputed interval remains held even if her team submits a project.
3. **Shortlisting after a classroom change** (D11, E02, E05, F01, I06). Hold a draft shortlist, shift an elective to the final's reporting time and release results. Before publication the leader cannot infer the result. After publication create an obligation only for eligible finalists, route permission to the actual instructor and remove the cancelled meeting from previous candidates. A non-finalist keeps Round 1 evidence.
4. **Two disconnected gates and an appeal** (G08, J01, J04, J06). Collect incompatible provisional stays for one person and reconnect the devices in both orders. Hold the disputed person, approve unaffected rows, use an independent reviewer and issue a corrected decision. The final state must be independent of upload order.
5. **Reversal while the final cap unit is pending** (I12, K06–K09, M09). Two ten-minute sources jointly meet the threshold. The ERP response is lost. One source is revoked while a second class waits for the last cap unit. Read back the first posting, correct only a system-owned mark and release the reservation only after reconciliation. Restore a backup and replay again. Check that the external marks and consumed cap units still agree.

## Reference checks and traceability

The original 13 unit tests passed unchanged. The separate audit script runs 19 characterization checks with synthetic data. Every example reproduced the listed v1 behavior. A match means the observation was reproduced. It does **not** mean the proposed control has been implemented. After a fix, deliberately update the expected outcomes or turn the relevant example into a regression test for the desired behavior.

Run `python audit_examples.py` beside the original `campus_rules.py` using Python 3.10 or later. Neither script needs network access. The checks exercise the Python module and straightforward date arithmetic. They do not test database concurrency, live authorization, QR identity verification, ERP behavior, web interfaces or physical attendance.

| Example | Observation | Interpretation |
|---|---|---|
| X01 | Full-team preview returns “no open seat”. | The helper has no named swap input. Design §3 includes the swap. |
| X02 | The same event ID suppresses overlapping roles. | The clash function lacks the role and venue information needed to tell compatible and incompatible duties apart. |
| X03 | Two single-absence flags are false while the combined remaining count is two, below three. | The per-person calculation is correct. A joint team calculation is missing. |
| X04 | Required in, mid, mid, out with one mid returns Present. | Set semantics discard repeated labels. Requires per-occurrence IDs. |
| X05 | Two distinct mid IDs with one missing return Partial. | Positive control for G01. |
| X06 | At 11:30:01 the permitted start becomes noon under zero tolerance. | Correct for the strict rule, with a queue fairness issue. |
| X07 | An 08:30 scan passed directly to the helper yields an 11:30 activation window. | The helper explicitly assumes a validated gate scan. A production service must actually provide this check. This alone yields no academic credit. |
| X08 | Identical shortlist IDs return identical students for Rounds 2 and 3. | The caller must supply the exact preceding result revision. |
| X09 | Two eligible people are returned after a third withdraws. | The helper supplies candidate people, with no minimum-size decision attached. |
| X10 | A handoff has zero gap between administrative stays. | Sound for occupancy. It cannot establish the preceding event's actual exit. |
| X11 | Forty minutes spanning noon create two 1,200-second candidates. | Correct for the configured threshold. The award policy is a separate question. |
| X12 | Two separated ten-minute segments satisfy cumulative 20 minutes. | Expected v1 policy. Contiguous mode would need a separate calculation. |
| X13 | Removing one of those segments changes eligibility from true to false. | The calculation works when rerun. Delivery of a correction remains an integration requirement. |
| X14 | An async record with a stale live permission contributes zero seconds. | Correct exclusion. |
| X15 | The sample registration deadline comes seven hours after the proposed prep deadline. | Walkthrough pp. 2 and 5 combined with design §9. An exception route is mentioned, but eligibility and timing are unspecified. |
| X16 | Two conflicting memberships collapse to a single output student. | The input violates the intended database invariant. Reject it before forming a set. |
| X17 | Two touching rounds yield no overlap. | Correct half-open intervals. A travel advisory is separate. |
| X18 | No verified intervals produces zero academic time. | Correct separation of activation and evidence. |
| X19 | The same two local rounds and one outside event flag Round 2 with a list and nothing with an iterator. | Materialize the reusable comparison input. Confirm equivalent output with both representations. |

### Source map

| Source | Where to look |
|---|---|
| Campus-Events-Design.md | §§1–3 actors, event definition and entry transitions. §4 privacy. §§5–7 permissions, evidence and locking. §§8–9 academic policy. §§10–12 schema, service contracts and acceptance tests. |
| Campus-Events-Walkthrough.pdf | pp. 2–3 schedule and deadline, p. 4 redacted warnings, pp. 5–6 overlapping duties and venue change, pp. 7–8 coverage and instructor routing. |
| campus_rules.py | Lines 39–55 entry and roster, 57–127 conflict and leader views, 129–162 checkpoints, handoff and activation, 165–191 evidence and candidate calculation, 204 onward baseline tests. |

### Technical references for implementation

- [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) supports deny-by-default access checks on each request. Apply the same idea to each institutional relationship, including proof and digest reads.
- [PostgreSQL date and time functions](https://www.postgresql.org/docs/current/functions-datetime.html) explain why a transaction-start timestamp can be stale after a lock wait. For C05, specify a guarded decision instant and evaluate the current clock there.
- [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) explain the behavior of nulls in check, unique and foreign-key constraints. For M01, make mandatory keys explicit. The v1 SQL shows selected constraints and does not establish that any deployed column is nullable.

The recommended thresholds, owners, priorities and approval paths are proposed design decisions. The technical references do not establish institutional attendance policy.
