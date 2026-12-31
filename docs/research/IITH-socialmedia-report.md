# IIT Hyderabad Extracurricular Participation, Attendance, Permissions and Software: Follow-up Deep Research Investigation

This report follows the 24-section research brief in full and uses the earlier IITH report only as a baseline to be independently checked. The earlier report correctly identified Student Affairs/FIC event oversight, the 2021 administrative route, instructor-level attendance discretion, AIMS/ERP infrastructure, and the absence of publicly verified automatic extracurricular “OD”; the new brief specifically requires testing those findings against 2024–2026 practice, software, firsthand accounts, edge cases and counterevidence. fileciteturn0file0 fileciteturn0file1

The most important new discovery is that a publicly indexed **2026 “65th Senate” Academic Handbook copy** repeats the same core attendance rule as the 2022 handbook: the Senate does not impose an institute-wide minimum percentage for passing a course, instructors may assign up to 10% weight to attendance, and missed in-semester tests/quizzes may be made up only at the instructor’s discretion where the reason is considered genuine. The 2026 copy is hosted on FlipHTML5 rather than an official IITH domain, so its text is directly observable but its publication provenance is not strong enough to label it independently “officially confirmed”; it nevertheless strongly corroborates that the 2022 rule had not obviously been replaced by a central 75% rule by mid-2026. citeturn360661search0turn887814view0

## Part I — Executive findings

**1. Executive summary.** The investigation does **not** establish an institute-wide extracurricular-attendance approval system at IIT Hyderabad in the sense of “an activity is approved, therefore affected students automatically receive OD/deemed attendance”. What it does establish is a layered and decentralised institutional structure. Student Affairs formally oversees the Student Gymkhana, clubs and approval/coordination of club events and fests; Sports has a separate FIC; the Academic Office controls official academic records and ERP/MIS; and individual course instructors retain substantial power over attendance weighting and make-up of in-semester assessments. citeturn290258search1turn290258search4turn999398search4turn360661search0turn887814view0

The strongest evidence-supported model therefore has **six distinct decisions**, not one: event approval; approval or recognition of an individual as a participant; permission or justification for absence; eligibility to ask for academic consideration; actual change to an attendance record; and any replacement quiz/lab/test. Public IITH material proves the first and proves course-level discretion over the last two, but does not expose a standard mechanism linking the layers. citeturn290258search1turn927496search4turn887814view0

The investigation also finds stronger evidence than the baseline report that **attendance practices genuinely vary in current day-to-day teaching**. A June 2026 r/IIT_Hyd discussion says the criterion “depends on the professors” and that some first-year courses have no attendance; a detailed April 2026 first-year account says some core-course instructors use no attendance requirement while others use 75%; a September 2026 MTech discussion likewise says attendance depends on the professor and many do not take it. These are firsthand-style anonymous accounts and therefore cannot prove institute-wide practice, but they independently align with official instructor discretion. citeturn801933reddit5turn801933reddit6turn486066reddit11 A November 2024 Civil Engineering review similarly says there is often no attendance criterion and that it varies by professor. citeturn723171search0turn723171search9

No public evidence found in this investigation demonstrates a central bulk mechanism that takes an approved 50-student event roster, maps those students automatically to registered courses, identifies the corresponding instructors, pushes a faculty notification, obtains acknowledgement, modifies course attendance records, and lets students verify the result. That is the central unresolved product-discovery question. The absence of public documentation is **not proof that no internal feature or email practice exists**.

The recommended verdict is **Conduct additional primary research before development**. The case for software remains plausible, particularly around structured rosters, notifications, status tracking and cross-system mapping, but the public evidence still does not show sufficient frequency, severity, or institutional desire for centralisation to justify building a production product.

**2. Most important discoveries.** The most consequential follow-up findings are: current 2026 firsthand reports continue to describe professor-level attendance variation; the 2026 Senate-handbook copy reproduces the “no Senate minimum / up to 10% attendance weight” rule; the current IITH Dashboard has active Android and iOS distribution but its published feature set concerns campus services rather than attendance approvals; Lambda’s AIMS Helper is for timetable extraction/upload rather than leave or attendance adjustments; a 2026 IITH biometric tender explicitly concerns **employees**, not undergraduate classroom attendance; and a separate OCS attendance-tracking policy shows that IITH can centrally verify participation using official email and ID-card scans in a particular programme, but this is not evidence that ordinary classes or extracurricular OD use the same system. citeturn360661search0turn400863search1turn400863search2turn589395view2turn486066search10turn486066search2

The employee-biometric distinction is particularly important. IITH’s October 2026 tender specifies 20–25 attendance devices for “employees”, with employee enrolment and reports such as leave, official duty and tour. It therefore cannot legitimately be cited as evidence that BTech/MTech classroom attendance is biometric. citeturn486066search10

**3. Direct answers to the primary research questions.** In the public record, a student activity may need organisational approval, but no published institute rule was found requiring every individual club participant to secure a standard academic “OD” before missing class. The formal authority for club events lies within Student Affairs/FIC Student Activities; the historical 2021 administrative manual routed student cultural/educational/scientific activities through Student Affairs, while the current FIC page still expressly lists approval and coordination of club events and fests. citeturn290258search1turn999398search10

Academic consequences are separate. The current-relevant policy evidence states that attendance weighting is announced by the instructor and that make-up of missed in-semester evaluations is discretionary. citeturn360661search0turn887814view0 No public source found says that a Dean Students approval letter automatically marks a student present, removes the missed class from an attendance denominator, or obliges an instructor to reschedule a quiz.

For the 50-student case, the public evidence does **not** establish who identifies each affected course, who resolves faculty-course mapping, whether a coordinator or each student contacts instructors, whether an authorised list is circulated by Student Affairs or Academic Section, or whether a faculty portal contains a bulk-acknowledgement function. These steps remain **Unverified**.

**4. Findings that confirm previous research.** The previous report’s major structural findings survive scrutiny: FIC Student Activities has formal responsibility for Gymkhana/clubs and event approval; Academic Affairs and Student Affairs are administratively distinct; the Senate attendance rule does not prescribe an institute-wide pass threshold; make-up of missed in-semester tests/quizzes is instructor-discretionary; IITH uses AIMS/ERP infrastructure; and no public evidence establishes automatic extracurricular OD. citeturn290258search1turn999398search4turn927496search4turn589395view2

**5. Findings that contradict or qualify previous research.** The baseline report called the 2022 handbook the latest publicly located comprehensive handbook. A newer 2026 copy labelled “65th Senate, 30-7-26” is now publicly indexed. Because it is not on an IITH-controlled domain, its authority must be treated cautiously, but it materially updates the evidence chronology. citeturn360661search1turn360661search0

The baseline also treated “biometric attendance system” mainly as an ambiguous legacy reference. The October 2026 tender resolves at least one contemporary use: the procured face/smart-card system is explicitly for **employees**. citeturn486066search10 That makes it even less defensible to infer student classroom biometrics from institutional procurement records.

**6. Newly discovered information.** Lambda’s software ecosystem has evolved materially. The current IITH Dashboard has a new application listing with 5K+ Google Play downloads and a July 2026 update; the iOS listing shows version history through 2026, including marketplace, mess registration, community, navigation and merchandise features. Neither store description advertises attendance, OD, leave, faculty notification or event-participant approval. citeturn400863search1turn400863search2 The older Android repository had 173 commits and no GitHub releases, while the current Lambda organisation points to a newer “Dashboard” repository updated in November 2026, indicating continued student development rather than abandonment of the broader product. citeturn589395view0turn400863search0

A useful counterexample to “IITH has no digital attendance capability” is the Office of Career Services credit policy, which describes centrally tracked session attendance, official-email verification for online activity and ID-card scanning for offline sessions. That shows the institute can operate structured attendance verification in a bounded programme; it does not show the same infrastructure feeds academic class attendance. citeturn486066search2

## Part II — Ground reality

**7. Actual classroom attendance practices.** The best-supported conclusion is **instructor/course variation**, not a uniform classroom method. The 2026 handbook copy says the instructor announces the attendance policy and may attach up to 10% weight to it. citeturn360661search0 Current student accounts independently report that some professors do not take attendance while others use strict thresholds; one April 2026 account specifically describes some core courses as “0 attendance policy” and others as “75%”. citeturn801933reddit6 A June 2026 r/IIT_Hyd reply says roughly half the first-year courses described by that respondent had no attendance, while a September 2026 MTech account says most professors in that respondent’s experience did not bother to take it. citeturn801933reddit5turn486066reddit11

Evidence by method is uneven:

| Method | Finding | Classification | Confidence |
|---|---|---|---|
| No attendance recorded | Multiple 2024–2026 firsthand-style reports | Corroborated practice | Moderate |
| Manual roll call | Historical/previously surfaced anecdotal evidence, not newly corroborated strongly in 2026 | Reported practice / Historical | Low–Moderate |
| TA-assisted attendance | General IIT teaching practice is visible elsewhere, but no strong IITH-specific current source was found | Unverified at IITH | Low |
| Signature sheet / printed register | No current public IITH-specific evidence found | Unverified | Very low |
| Excel / Google Sheets | No reliable classroom-specific IITH evidence found | Unverified | Very low |
| Google/Microsoft Forms | No reliable classroom-specific IITH evidence found | Unverified | Very low |
| QR/RFID/NFC | No ordinary-classroom evidence found | Unverified | Very low |
| Fingerprint/face biometric | 2026 system is explicitly for employees, not class attendance | Officially confirmed non-equivalence | Very high citeturn486066search10 |
| LMS/Moodle | No evidence sufficient to establish institute-wide classroom attendance use | Unverified | Low |
| AIMS/ERP attendance | Secondary/student-project claims suggest attendance viewing, but no official public manual was found proving the present workflow | Secondary report / Unverified | Low–Moderate citeturn486066search8 |
| Attendance through quizzes/class activities | Continuous evaluation and in-class tests are explicitly contemplated by academic rules | Officially confirmed as evaluation mechanism, not necessarily “attendance taking” | High citeturn360661search0turn887814view0 |

A third-party FAQ claims AIMS/ERP lets students monitor attendance, but that site is not an official IITH source and should not be used as decisive evidence. citeturn486066search5 A student ERP redesign project also says the ERP is used to view grades and attendance, but it is a design/project artefact rather than authoritative product documentation. citeturn486066search8 The prudent conclusion is that **some attendance visibility may exist digitally, but public evidence is insufficient to state its coverage, accuracy or current deployment institute-wide**.

**8. Actual extracurricular participation practices.** IITH has a dense, active student-organisation ecosystem. The current SciTech Council lists Aero, Cepheid, Elektronica, Kludge, Infero, Lambda, Epoch, Robotix, Torque, Glitch, Möbius, QET, Blockspace, Alpha and Tinkerers’ Lab. citeturn801933search0 The current freshers’ material identifies cultural and technical clubs and says Lambda builds software, applications and websites for the IITH community; Elektronica’s guide explicitly mentions representation of IITH in competitions including the Inter-IIT Tech Meet. citeturn274743search94 Student Gymkhana office-bearer structures for 2026–27 include President, General Secretaries, Academic Affairs, SciTech, Sports and UG/PG representatives. citeturn297939search0

Elan & nVision remains an institute-recognised student-run event; the official 2026 IITH event page dates the festival to 9–11 January 2026, while the institute press note describes it as student-run and records large external participation. citeturn487548search5turn487548search11 These sources prove organisational scale but do not establish academic attendance concessions for organisers.

**9. Actual permission and approval procedures.** The strongest current rule is organisational: the FIC Student Activities “looks after” Student Gymkhana and clubs and has responsibility for “approval and coordination of club events and fests”. citeturn290258search1 The 2021 Administrative Manual remains the most detailed public route for student cultural/educational/scientific activities, sports and fests; because it is five years old, its intermediate titles and routing must be treated as **Historical official process**, not automatically current. citeturn999398search10

No current public form was found titled “extracurricular permission”, “OD”, “official duty”, “sports leave” or equivalent for ordinary UG participation. The current Academic Forms site does list a Casual Leave Form for PG/PhD students, while the linked historical form itself lists multiple programmes and requires reason/supporting documents and sanction fields, creating scope ambiguity rather than proving an extracurricular route. citeturn999398search1turn999398search9

**10. Actual attendance consideration practices.** The public evidence supports **discretion rather than entitlement**. The 2026 handbook copy reiterates that the Senate does not mandate minimum attendance and that instructors may attach up to 10% weight. citeturn360661search0 It also states that make-up for missed in-semester evaluations such as midsems/tests/quizzes is at the instructor’s discretion and requires the instructor to be convinced the reason is genuine. citeturn887814view0

No evidence located establishes any of the following institute-wide: “OD” code; deemed-present status; exclusion from attendance denominator; attendance credit for official representation; automatic sports/cultural leave; mandatory make-up lab; guaranteed rescheduled quiz; or post-event certificate automatically triggering a record correction. These are **Unverified**, not disproved.

**11. How professors receive participation information.** This remains the largest operational evidence gap. No public circular, form, GitHub feature, ERP manual or Student Affairs instruction located in this investigation shows a standard mechanism by which approved participant rosters are mapped to courses and then sent to instructors.

For the 50-student, multi-department case, the evidence-supported state is:

```mermaid
flowchart LR
    A[Recognised organisation / event]
    B[Student Affairs or relevant FIC approval]
    C[Approved participant roster?]
    D[Course mapping]
    E[Instructor notification]
    F[Instructor acknowledgement / decision]
    G[Attendance or assessment update]
    H[Student verification]

    A --> B
    B -. "public mechanism not found" .-> C
    C -. "unknown" .-> D
    D -. "unknown" .-> E
    E -. "unknown" .-> F
    F -. "course discretion partly confirmed" .-> G
    G -. "unknown" .-> H
```

Only the event-approval end and instructor discretion are well supported. citeturn290258search1turn360661search0turn887814view0 Everything in the middle is intentionally marked unknown.

**12. Role of club coordinators and faculty advisers.** The Gymkhana Constitution establishes coordinators/heads and council structures and says club heads/overall coordinators report to elected Gymkhana office-bearers. citeturn297939search5 It also states that the Cultural & Literary Secretary coordinates inter-collegiate and Inter-IIT cultural activity and consults the FIC Student Activities. citeturn297939search6 None of those powers is an academic attendance authority.

The Academic Affairs Council represents student academic concerns and meets faculty/deans, but that representational role should not be mistaken for power to alter course attendance. citeturn297939search2 Faculty advisers have documented academic advisory functions in the handbook structure, but no generic rule was located giving a club faculty adviser power to mark students present.

**13. Bulk participation procedures.** Large rosters are operationally plausible—major festivals, Inter-IIT teams, sports meets and institute volunteering inherently involve groups—but no public IITH bulk-attendance schema, CSV/Excel template, ERP screen, API or batch faculty-notification mechanism was located. The absence is particularly notable because IITH’s systems already support online course registration and because Lambda’s AIMS Helper can extract course registration information into a timetable, showing that student-course data exist in machine-readable workflows somewhere. citeturn360661search6turn589395view2

**14. Post-event participation verification.** No institute-wide policy requiring proof of actual participation before academic attendance consideration was found. Event systems can verify attendance in other contexts: the OCS policy centrally tracks participation through official email and ID-card scanning, and public event-registration systems use QR or registration confirmation. citeturn486066search2turn486066search4 Those examples show technical feasibility, not a current extracurricular-academic rule.

**15. Departmental and instructor-level variations.** Variation is the most consistently corroborated practice. The official/handbook rule delegates attendance weighting to instructors; student reports from 2024, 2025 and 2026 describe professors ranging from no attendance to strict thresholds; review sites similarly report that criteria differ by professor. citeturn360661search0turn801933reddit6turn723171search0turn723171search3

The public evidence is not sufficient to produce a reliable department-by-department map. One Civil Engineering review reports professor variation; the 2026 first-year account reports core/non-core variation; the 2026 MTech comment reports relaxed attendance in that individual’s experience. citeturn723171search9turn801933reddit6turn486066reddit11 None should be universalised.

**16. Scenario-by-scenario findings.** The 45 required scenarios are summarised below. “Unknown” means no defensible current public procedure was found.

| # | Scenario | Evidence-supported finding | Classification / confidence |
|---|---|---|---|
| 1 | Individual club workshop during class | Event may be approved; academic outcome instructor/course-dependent | Official + Unverified / Moderate |
| 2 | Group at internal event | Group activity common; bulk academic treatment unknown | Official occurrence + Unverified / Moderate |
| 3 | Club responsibilities | Organisational role recognised; no automatic class relief found | Official + Unverified / High |
| 4 | Coordinator organising event | Event-approval responsibility exists; attendance benefit unknown | Official + Unverified / High |
| 5 | Institutional volunteer | Volunteering occurs; academic accommodation unpublished | Official occurrence + Unverified / Moderate |
| 6 | Rehearsals | Plausible and common in cultural clubs; no rule found | Unverified / Low |
| 7 | Sports practice | Sports structure official; class relief not published | Official + Unverified / Moderate |
| 8 | Training camp | No specific academic rule located | Unverified / Low |
| 9 | Technical project work | SciTech clubs active; no class-attendance entitlement | Official + Unverified / High |
| 10 | Inter-IIT preparation | Constitution recognises Inter-IIT coordination | Official occurrence; academic process unknown / Moderate citeturn297939search6 |
| 11 | External IITH representation | Clearly occurs | Official occurrence; academic outcome unknown / Moderate |
| 12 | External hackathon | No common IITH academic-permission route found | Unverified / Low |
| 13 | External cultural competition | Inter-collegiate coordination recognised | Official occurrence + Unverified process / Moderate |
| 14 | ELAN & nVision organising | Student-run fest confirmed | Official occurrence; attendance treatment unknown / High citeturn487548search5turn487548search11 |
| 15 | Convocation volunteering | No current attendance-concession rule found | Unverified / Low |
| 16 | Academic conference | General leave/academic structures exist; extracurricular equivalence not established | Unverified / Low |
| 17 | Research exhibition | No common rule found | Unverified / Low |
| 18 | Travel days | No standard extra-day rule found | Unverified / Very low |
| 19 | Ordinary lecture missed | Attendance policy depends on instructor | Officially confirmed / High |
| 20 | Tutorial missed | No special extracurricular rule; likely course-dependent | Inferred / Low–Moderate |
| 21 | Compulsory lab missed | Lab evaluation is continuous; compensation rule not published | Official evaluation structure + Unverified remedy / Moderate citeturn887814view0 |
| 22 | Surprise quiz missed | Make-up discretionary for genuine reason | Officially confirmed / High |
| 23 | Scheduled examination missed | No extracurricular reschedule entitlement found | Unverified / Low |
| 24 | Graded classroom activity missed | Instructor evaluation rules govern | Official general rule / Moderate |
| 25 | Multi-department group | Organisationally possible; cross-department academic mapping unknown | Inferred + Unverified / Moderate |
| 26 | 10-person bulk request | No published batch process | Unverified / Low |
| 27 | 50–100-person request | No published batch process or automated mapping | Unverified / Low |
| 28 | Multi-week activity | Would collide with formal academic leave rules; no activity-specific shortcut found | Official general leave + Unverified / Moderate |
| 29 | Partial-day absence | No published special procedure | Unverified / Low |
| 30 | Emergency approval | No current public emergency student-activity route found | Unverified / Low |
| 31 | Retrospective attendance request | No published extracurricular process | Unverified / Low |
| 32 | Student added after approval | Roster amendment process unknown | Unverified / Very low |
| 33 | Student withdraws after approval | Roster amendment process unknown | Unverified / Very low |
| 34 | Approved but does not participate | Verification consequence unknown | Unverified / Very low |
| 35 | Professor refuses consideration | Instructor discretion makes this institutionally possible for some academic outcomes; no appeal rule found | Inferred / Moderate |
| 36 | Professor forgets adjustment | No verification/escalation process found | Hypothetical / Very low |
| 37 | Incorrect attendance | Digital/manual challenge pathway not publicly established | Unverified / Low |
| 38 | Event cancelled | Attendance-reversal process unknown | Unverified / Very low |
| 39 | Professors decide differently | Strongly consistent with instructor discretion | Inferred / High |
| 40 | Outside academic hours | Academic attendance issue ordinarily does not arise | Inferred / High |
| 41 | Institute suspends classes | No current generic festival suspension rule located | Unverified / Low |
| 42 | Unrecognised organisation | No basis found for institutional attendance consideration | Inferred / Moderate |
| 43 | Repeated participation | No cap found | Unverified / Very low |
| 44 | Student in multiple organisations | No consolidated tracking rule found | Unverified / Very low |
| 45 | Examination-period event | No extracurricular right to displace scheduled exam found | Unverified / Low |

**17. Exceptions, rejected requests and unusual cases.** Public material is particularly weak on rejections. No reliable public dataset or recurring firsthand corpus was found showing rejection rates, delayed approvals, forgotten attendance corrections, fraudulent claims or appeals. The 2026 handbook’s instructor discretion over make-up inherently creates the possibility of different outcomes for equivalent reasons, but it does not prove widespread conflict. citeturn887814view0

## Part III — Systems and administration

**18. Existing academic software.** IITH’s Academic Office states that it maintains official academic records and manages academic ERP/MIS systems. citeturn999398search4 The Computer Centre says LDAP authentication is integrated with ERP, AIMS and other institutional applications. citeturn999398search0 External access instructions separately reference AIMS/ERP. citeturn999398search7

The 2021 ERP corrigendum identifies AIMS as a legacy student-lifecycle system whose data were to be migrated into the new ERP; it also lists a biometric system among other legacy systems. citeturn999398search8 These documents establish system existence and integration ambitions, not the present configuration of every module.

**19. Existing attendance systems.** Three distinct categories must be kept separate. First, **classroom academic attendance**, for which no authoritative public technical manual was found. Second, **employee time attendance**, for which the 2026 tender explicitly specifies face/smart-card devices and employee attendance/official-duty reporting. citeturn486066search10 Third, **programme/event attendance**, for which OCS documentation shows ID-card and official-email verification in its own credit system. citeturn486066search2

This separation materially reduces the risk of false product assumptions.

**20. Student-developed applications.** Lambda describes itself as IITH’s software development club and lists IITH Dashboard, campus security, cab sharing and other community projects. citeturn290258search6turn400863search0 The older Dashboard Android repository links to Google Play, has 173 commits and no formal GitHub releases. citeturn589395view0 The old backend exposes cab-sharing, bus and dining endpoints, not attendance or OD routes. citeturn589395view1turn400863search7

The AIMS Helper extension extracts a timetable from the AIMS Course Registration page and allows it to be uploaded to IITH Dashboard. citeturn589395view2 That is evidence of student-built academic-data convenience tooling, but no public source shows sanctioned write-access to attendance or leave records.

The current Dashboard is actively distributed. Google Play describes cab pooling, transport, mess schedules and lost-and-found; Apple’s 2026 release history adds marketplace, mess registration, IITH Community, navigation and merchandise. Neither advertises attendance approval. citeturn400863search1turn400863search2

**21. Communication methods.** Institutional email is clearly available and embedded in the organisational structure; Student Affairs, Academic Office and clubs publish official addresses. citeturn487548search7turn927496search2 Public club material also shows WhatsApp being used for community coordination—for example, Inventure publicly links a WhatsApp join channel—and Lambda publicly advertises Discord. citeturn274743search9turn274743search0

Those findings establish communication-channel use, **not** that WhatsApp or Discord is a formal attendance-approval channel. No private groups were accessed.

**22. Documents, forms and data requirements.** The current Academic Forms page exposes UG, PG and PhD forms; the casual-leave form requests student identity, programme/branch, leave period, reason, supporting documents and sanction/recommendation. citeturn999398search1turn999398search9 No current publicly accessible extracurricular roster form was found asking for event, participant roll numbers, course IDs, affected sessions, instructor names, approval status and post-event verification.

For a future workflow, those fields would be logically useful, but they must not be described as current institutional requirements.

**23. Stakeholder responsibility matrix.**

| Stakeholder | Publicly supported role | Attendance authority established? |
|---|---|---|
| Student | Initiates academic/leave requests and participates in activities | No central modification power |
| Club head/coordinator | Organises club activity | No |
| Domain secretary | Coordinates relevant Gymkhana domain | No |
| Gymkhana President | Represents and coordinates student body | No |
| Academic Affairs Secretary/Council | Represents academic concerns | No |
| FIC Student Activities | Approves/coordinates club events/fests | Event authority, not proven attendance authority citeturn290258search1 |
| FIC Sports | Oversees sports domain | Attendance authority not established |
| Dean Students | Student-affairs authority | No published course-record modification power |
| Faculty Adviser / DUGC / DPGC / HoD | Academic advice/recommendation in formal processes | Case-specific |
| Course instructor | Course attendance policy and in-semester make-up discretion | Yes, course-level academic discretion citeturn360661search0turn887814view0 |
| Academic Office | Official academic records, ERP/MIS | Administrative record ownership; no public extracurricular policy authority citeturn999398search4 |
| IT/DTX/ERP staff | Technical systems | No academic decision authority |
| Lambda | Student software development | No institutional academic approval authority |

**24. Evidence-supported workflow diagrams.** Event approval and academic consequence must be represented separately.

```mermaid
sequenceDiagram
    participant O as Student organisation
    participant SA as FIC Student Activities / Student Affairs
    participant S as Student
    participant I as Course instructor
    participant AO as Academic Office

    O->>SA: Event/activity approval request
    SA-->>O: Approval / coordination decision
    O-->>S: Participant selection/assignment
    Note over O,S: Publicly documented mechanism for roster-to-course mapping not found
    S-->>I: Communication path unknown; individual contact is plausible but unverified
    I-->>S: Course-specific attendance / make-up decision
    Note over I,AO: Central attendance-update mechanism not publicly verified
```

The first and last decision domains are supported; the middle communications are explicitly unknown. citeturn290258search1turn360661search0turn887814view0

The 13 required workflows have the following evidence status:

| Workflow | Current reconstruction |
|---|---|
| Individual participation | Organisation-level approval known; academic-absence process unknown |
| Club member participation | Same |
| Bulk participation | No published bulk mechanism |
| Event organisation | FIC-SA approval/coordination confirmed |
| Volunteering | Organisation-specific; academic impact unknown |
| Inter-IIT | Gymkhana coordination role confirmed; academic accommodation unknown |
| Sports representation | FIC Sports exists; attendance rule unknown |
| External travel | Activity/travel authorisation may exist; academic treatment not publicly established |
| Attendance consideration | Instructor/course policy governs the documented academic side |
| Assessment accommodation | In-semester make-up discretionary |
| Attendance correction | No current public process found |
| Post-event verification | No institute-wide rule found |
| Rejection/appeal | No extracurricular-specific public appeal route found |

**25. Institutional and technical dependencies.** Any real deployment that maps event participants to courses would require institutional cooperation because the authoritative inputs—student identity, live registration, course roster, timetable, instructor-course mapping and potentially attendance records—sit within institutional systems. The Academic Office controls academic records/ERP-MIS, while LDAP provides institutional identity infrastructure. citeturn999398search4turn999398search0

A student team can independently build a prototype, form, roster tool or notification layer. It cannot legitimately grant academic permission, mutate authoritative attendance records, or become a trusted identity/records system without formal institutional authorisation.

## Part IV — Research evidence

**26. Reddit findings.** Reddit produced the strongest recent firsthand-style evidence on classroom attendance. A June 2026 r/IIT_Hyd discussion says attendance strictness depends on the professor. citeturn801933reddit4turn801933reddit5 An April 2026 first-year account describes some core-course instructors as using 0 attendance policy and others 75%, while a September 2026 MTech response similarly says attendance depends on professors and many do not take it. citeturn801933reddit6turn486066reddit11 A 2025 complaint also says there is no official central threshold but some professors award marks for attendance. citeturn801933reddit9

These accounts corroborate **variation**, not any specific universal percentage. No strong Reddit evidence found in this search established a standard extracurricular OD workflow, consolidated roster circulation or automatic faculty notification.

**27. Quora findings.** Quora was partially accessible through search indexing but directly blocked in some accesses. A response attributed to an IITH EE student who graduated in 2026 describes students balancing substantial academics with Gymkhana/extracurricular responsibilities, but it does not document an attendance-permission procedure. citeturn508115search0turn508115search1 Older IITH experience accounts similarly demonstrate active clubs and responsibilities but are historical and do not establish present administrative practice. citeturn508115search4

**28. YouTube findings.** Public IITH videos from April 2026 show current students describing academics, faculty, fests and campus life; the accessible metadata did not expose detailed attendance/permission workflow transcripts. citeturn508115youtube25turn508115youtube26 Echo IITH is publicly identifiable as the official student-media body and has student-focused content, but this search did not obtain a transcript documenting OD or roster handling. citeturn274743youtube101 No claim about unseen video contents has been made.

**29. X, Instagram and Facebook findings.** Search-indexed results exposed institutional/festival social accounts and event promotion, but no reliable accessible post was found stating that IITH students receive academic attendance for club work or that faculty are notified through those platforms. Elan & nVision’s public Linktree confirms its social footprint; the institutional event page confirms the event itself. citeturn487548search9turn487548search5 Platform access and indexing constraints mean this category should be treated as **partially accessible / no decisive evidence**, not “fully searched and disproven”.

**30. LinkedIn findings.** Lambda’s organisation page and student profiles demonstrate real campus-software work. One current student profile describes UI/UX work for IITH entry systems and Dashboard; another describes a mess-allocation web application and role-based workflows, but neither proves institutional deployment of an academic attendance system. citeturn487548search0turn487548search1 Another student project, EntryXpert, includes QR check-in and attendance tracking for events; this is useful evidence that student developers build attendance-capable products but not evidence of institute adoption. citeturn487548search2

**31. Messaging and student-community findings.** Lambda publicly advertises Discord, while Inventure exposes a WhatsApp join mechanism. citeturn274743search0turn274743search9 Public Reddit posts also advertise a 2026 IITH counselling WhatsApp community, but that community concerns admissions rather than academic permissions. citeturn274743reddit96 Telegram searches produced IITH-related event announcements but no credible extracurricular-attendance workflow. citeturn274743search29 Private Discord, Telegram and WhatsApp content was not accessed.

**32. College review platform findings.** Collegedunia provides a 2024 Civil Engineering review stating that attendance criteria often do not exist but vary with professor. citeturn723171search0turn723171search9 Shiksha includes a review saying IITH has no compulsory attendance and that marking is decided by the respective professor. citeturn723171search3 CollegeBatch reports a vibrant event ecosystem and accessible professors but does not expose an OD system. citeturn723171search5 Careers360 content was found but did not provide comparably useful attendance-procedure evidence. citeturn723171search6 CollegeDekho was accessible, but its reviewed material similarly did not establish the workflow. citeturn723171search26

College Pravesh and GetMyUni searches produced no sufficiently relevant first-person attendance-process evidence in the returned results. This is a “no useful finding” outcome, not proof those platforms contain none.

**33. Student publications and election manifesto findings.** The strongest historical student-publication source located is Lexicon, the former official blog of the Literary Society. A 2017 Academic Affairs Secretary candidate proposed a tracked academic grievance form and Gymkhana portal integration, indicating a historical concern with accountability and status visibility. citeturn297939search1 It is **Historical + Proposed**, not evidence that such a portal exists now or that attendance approval was the problem addressed.

Current Gymkhana pages expose office bearers and the constitution but not a comprehensive archive of 2024–2026 election manifestos. citeturn297939search0turn297939search5 No current manifesto found in this search claimed an OD system or promised automated attendance approval.

**34. GitHub and application-store findings.** Lambda’s GitHub organisation is active, and the current Dashboard repository ecosystem was updated in 2026. citeturn400863search0 The legacy Dashboard backend is limited to campus-service endpoints; AIMS Helper supports timetable generation/upload; current app-store descriptions emphasise campus utilities rather than attendance or permissions. citeturn589395view1turn589395view2turn400863search1turn400863search2

Therefore, the classification is **Directly observed deployed/current app for Dashboard; Directly observed student tooling for AIMS; no public evidence of attendance-approval feature**.

**35. Official policy versus actual practice.**

| Topic | Official/policy evidence | Reported practice | Assessment |
|---|---|---|---|
| Minimum attendance | Senate does not mandate institute-wide pass percentage in 2022; same text appears in 2026 65th-Senate copy | Students report 0%, 75%, or no attendance depending on professor | Strong alignment: instructor variation is real citeturn927496search4turn360661search0turn801933reddit6 |
| Attendance marks | Up to 10% may be allocated | Students/reviews report professors using attendance marks | Corroborated citeturn360661search0turn801933reddit9 |
| Extracurricular leave | No current public institute-wide rule located | No strong firsthand standard OD practice found | Unverified |
| Event approval | FIC-SA explicitly responsible | Large student-run activities visibly occur | Confirmed citeturn290258search1turn487548search11 |
| Make-up tests/quizzes | Instructor discretion for genuine reason | Current reports show professor-specific academic practices | Confirmed policy; practice likely variable citeturn887814view0 |
| Bulk roster | No public rule | No verified current workflow found | Unverified |
| Classroom biometric | No official student-class rule found | 2026 tender is employee-only | Strong negative evidence against biometric inference citeturn486066search10 |

**36. Contradictory evidence.** There is no real contradiction between students saying “75%” and the Senate saying “no minimum”: the policy permits instructors to adopt attendance rules for individual courses. citeturn360661search0turn801933reddit6 The 2020 RTI response is even more explicit historically, saying instructors could choose attendance policy between 0% and 100% if announced at the start. citeturn927496search3 That RTI answer is historical and programme-context-sensitive, but it helps explain apparent student-policy disagreement.

A more substantive uncertainty is attendance visibility in ERP. Secondary sources and student design materials claim students can check attendance, while no authoritative current public ERP manual was located. citeturn486066search5turn486066search8 This remains **Conflicting/insufficient evidence**, not a confirmed feature.

**37. Research coverage and access limitations.**

| Platform/source | Result | Access status | Useful evidence |
|---|---|---|---|
| Official IITH sites | Extensively searched | Publicly accessible | Strong |
| Gymkhana / DoST | Extensively searched | Publicly accessible | Strong |
| Reddit | Multiple threads/comments/nested replies examined | Public/search accessible | Strong for attendance variation |
| Quora | Search-indexed answers; some robots restrictions | Partial | Moderate/historical |
| YouTube | Metadata/descriptions accessible; transcript depth uneven | Partial | Limited |
| X | Search-index visibility limited | Partial/search-index only | No decisive workflow evidence |
| Instagram | Search-index visibility limited | Partial | No decisive workflow evidence |
| Facebook | Search-index visibility limited | Partial | No decisive workflow evidence |
| LinkedIn | Public profiles/company pages | Partial-public | Useful for software projects |
| Discord | Public Lambda community reference found | Private conversations inaccessible | No workflow evidence |
| Telegram | Public indexed channels searched | Partial | No decisive evidence |
| WhatsApp | Public links/references only | Private content not accessed | Communication use only |
| Threads | Searches attempted; no useful indexed evidence | Limited | None |
| Medium | Public IITH club pages found | Public | No attendance evidence |
| Substack | Public IITH guest-lecture post found | Public | No workflow evidence |
| Notion | No relevant public result obtained | Search-index only | None |
| Google Groups | No relevant public result obtained | Search-index only | None |
| ResearchGate | No useful process evidence | Search-index only | None |
| Blind | No useful IITH-specific evidence | Limited indexing | None |
| Google Maps reviews | No sufficiently reliable operational evidence used | Limited | None |
| Podcasts | Search overlap with YouTube/student media | Partial | No decisive evidence |
| Collegedunia | Reviews accessible | Public | Useful |
| Shiksha | Reviews accessible | Public | Useful |
| Careers360 | Reviews accessible | Public | Limited |
| College Pravesh | Searched | Public/search | No useful result |
| GetMyUni | Searched | Public/search | No useful result |
| CollegeDekho | Reviews accessible | Public | Limited |
| CollegeBatch | Reviews accessible | Public | Useful |
| GitHub | Repositories inspected | Public | Strong for software scope |
| Google Play | Listing accessible | Public | Strong for current app |
| Apple App Store | Listing accessible | Public | Strong for current app |
| Private institutional ERP/AIMS | Not accessed | Authentication required | Unknown |
| Private student chats | Not accessed | Private | Unknown |

No private content, authenticated portal, security test, credential use or unauthorised software inspection was performed.

## Part V — Product discovery

**38. Confirmed operational problems.** The only problems that can be called **confirmed** from public evidence are narrower than the initial product premise. First, academic treatment is inherently decentralised because instructors set attendance policies and make-up decisions. citeturn360661search0turn887814view0 Second, activity approval and academic-record authority reside in different organisational domains. citeturn290258search1turn999398search4 Third, public documentation does not make the bridge between them clear.

That is enough to call **policy/process clarity** a legitimate discovery problem. It is not enough to call “manual OD processing at scale” a confirmed operational failure.

**39. Reported operational problems.** Recent student evidence mainly reports attendance variation and strict/lenient professors rather than lost OD requests or mass roster failures. citeturn801933reddit5turn801933reddit6turn486066reddit11 Historical Lexicon material reported accountability/status concerns in academic grievance processes, but that cannot be projected into 2026 extracurricular administration. citeturn297939search1

**40. Hypothetical problems requiring validation.** Repetitive professor emails, roster duplication, late participant changes, faculty forgetting adjustments, inability to see approval status, post-event fraud, cross-department mapping, bulk attendance edits and missing audit history remain **hypotheses**. They are plausible because of the federated structure, but no frequency or severity data were found.

**41. Stakeholder pain points.** The strongest likely student pain point is uncertainty about academic consequences when instructors differ. The strongest likely coordinator pain point is cross-course coordination for large groups. The likely faculty pain point is deciding authenticity and handling exceptional academic work. The likely administrator pain point is record authority across Student Affairs and Academics. These are **Inferred** from the documented structure; primary research is needed before treating them as observed pain.

**42. Root cause analysis.** The probable root cause, if users report friction, is not simply “lack of software”. Three deeper causes are visible: **policy decentralisation**, because instructors retain academic discretion; **organisational separation**, because Student Affairs approves activities while Academic Affairs owns records; and **information-model separation**, because event membership and course enrolment are different datasets. citeturn290258search1turn999398search4turn360661search0

Software can reduce communication and data-mapping friction but cannot decide whether event approval should confer attendance.

**43. Existing solutions and workarounds.** Existing assets include institutional email, AIMS/ERP, LDAP identity, Academic Forms, Student Affairs approvals, student-built Dashboard, AIMS timetable extraction and ordinary messaging channels. citeturn999398search0turn999398search1turn400863search1turn589395view2 The institute also has demonstrated event/session verification using official email and ID scanning in OCS. citeturn486066search2

These assets materially weaken the case for a wholly separate platform.

**44. Unmet needs.** The only defensible publicly evidenced unmet need is **clarity/visibility of the end-to-end rule**. A current student or coordinator cannot learn from public materials whether approved extracurricular participation causes any formal academic consequence, who must contact instructors, how to handle 50-person cross-department rosters, or how to verify an adjustment.

Whether users actually need a software workflow rather than a published SOP remains unknown.

**45. Software opportunity assessment.** A genuine software opportunity is **possible but unproven**. It becomes strong only if primary research finds all of the following together: frequent multi-student requests; repeated manual re-entry of the same roster; predictable authority; identifiable course/instructor mapping; faculty need for structured notification; measurable delays/errors; and no adequate ERP module.

A stand-alone attendance platform is currently the weakest option because it would duplicate academic authority and require privileged access to records.

**46. Alternative solution comparison.**

| Approach | What it could solve | Main limitation | Present assessment |
|---|---|---|---|
| No intervention | Avoids unnecessary build | Leaves ambiguity | Viable if pain is rare |
| Publish SOP/FAQ | Clarifies roles and entitlement | No automation | Strong low-cost first option |
| Standard permission template | Standardises evidence | Still manual | Strong if volume low |
| Standard institutional email | Improves legitimacy/consistency | Does not map courses automatically | Strong early intervention |
| Google Forms/Sheets | Roster collection/status | Weak authority/audit/integration | Useful pilot |
| Policy/process reform | Resolves entitlement and authority | Requires governance decision | Necessary if policy is root cause |
| Better faculty communication | Reduces missed notices | Still manual | High value if communication is the pain |
| Extend AIMS | Uses academic system of record | Depends on legacy roadmap/API | Potentially strong |
| Extend ERP | Best institutional fit | Requires IT/admin sponsorship | Strongest software candidate if need confirmed |
| Extend Dashboard | Good student UX | Dashboard is not system of record | Suitable front end, not final authority |
| Standalone approval platform | Flexible | Duplicates identity, course, attendance data | High integration risk |
| Club/event platform | Useful organisationally | Does not solve academic authority | Secondary |
| Attendance platform | Direct record management | Policy/privacy/instructor autonomy barriers | Poor fit presently |
| Participation verification | Handles post-event truth | Does not grant accommodation | Useful module only |
| Integration layer | Joins event roster with ERP/course data | Requires institutional APIs and ownership | Potentially ideal if systems fragmented |

The institute’s existing ERP/MIS role and Lambda’s active Dashboard make **extension/integration preferable to greenfield duplication** if software is eventually justified. citeturn999398search4turn400863search0

**47. Institutional adoption feasibility.** Adoption would require at minimum Student Affairs, Dean Academics/Academic Office, ERP/IT administrators and course instructors. LDAP provides an identity primitive, but data about course registrations and academic records are institutionally controlled. citeturn999398search0turn999398search4

Privacy concerns include revealing a student’s timetable/course registration to club personnel, exposing faculty rosters, storing reasons for absence, retaining participation history and creating auditable academic decisions. Role-based access and retention rules would need formal approval.

**48. Reasons building a new product may be unnecessary.** IITH already has AIMS/ERP, institutional authentication, active digital-transformation capability and a student-developed campus app. citeturn999398search0turn999398search4turn999398search6turn400863search1 If the actual process is only a few exceptional emails per semester, or if instructors deliberately decide accommodations case by case, new software would add complexity without solving the policy issue.

It may also be unnecessary if an internal ERP leave/attendance feature already exists but is not visible publicly. That possibility remains unresolved because authenticated systems were not accessed.

**49. Recommendations and decision criteria.** The evidence supports a staged decision: first validate the actual high-volume workflow; then clarify policy; then choose the smallest intervention. A production build should require evidence from at least several independent activity domains—e.g. sports, a major festival, SciTech and institutional volunteering—that the same coordination problem recurs and causes real academic or administrative harm.

The recommended verdict is **Conduct additional primary research before development**.

## Part VI — Further validation

**50. Remaining unanswered questions.** The high-priority unknowns are whether an internal OD/duty-leave circular exists; whether ERP exposes an attendance exception workflow; whether students can reliably view attendance; whether organisers submit consolidated rosters; who maps students to instructors; whether approved and actual-participant lists differ; who can amend a roster; whether faculty acknowledgement is required; who owns an attendance correction; whether labs and quizzes are handled differently; whether travel days qualify; whether retrospective claims are allowed; whether any appeal exists; and how often any of this happens.

**51. Primary research plan.** Start with evidence-rich behavioural interviews rather than opinion surveys. Obtain one recent real case each from Sports/Inter-IIT, a major fest, a SciTech club, a cultural club and an institutional volunteer programme. For each case, reconstruct timestamps, artefacts, actors and system touchpoints. Next interview 4–6 course instructors who were affected by those same cases and compare their account against organisers’ accounts. Then validate with Student Affairs and Academic Office. Only after the process is reconstructed should a student survey estimate prevalence.

The key unit of analysis should be a **specific event-participation case**, not a respondent’s abstract belief about policy.

**52. Stakeholder interview questionnaires.** Separate non-leading guides for all 20 required groups are below.

| Stakeholder | Core behavioural questions |
|---|---|
| UG students | “Tell me about the last extracurricular activity that overlapped class. What did you do first? Who did you contact? What happened to attendance/quiz/lab? How did you verify the outcome?” |
| PG students | “Describe your last academic-hours activity or leave. Which form/system/person did you use? What was different from UG practice, if anything?” |
| PhD scholars | “Describe the last absence connected to academic/external representation. Was it treated as leave, duty, travel or something else?” |
| Active club members | “Which recent activities occurred in class hours? Did you seek any academic consideration?” |
| Club coordinators | “Show the steps from participant selection to final academic communication in the last real case. How did you manage changes?” |
| Club heads | “What approvals are distinct—event, funds, participation, travel, class absence? Which do you personally own?” |
| Festival organisers | “For the last large organising team, how were student lists maintained and communicated? Which academic conflicts occurred?” |
| Institutional volunteers | “Who recruited you, and what were you told about classes? Did you receive written permission or simply coordinate yourself?” |
| Inter-IIT participants | “For your last meet, who selected the team, approved travel and communicated academic absence? What happened with labs/quizzes?” |
| Sports captains | “How are practice, camp and competition rosters created? Are travel days treated differently?” |
| Gymkhana representatives | “What current process replaced or retained the 2021 administrative route? Which office receives student lists?” |
| Department representatives | “Do departments receive event-participant lists? If yes, who forwards them and what action follows?” |
| Faculty advisers | “When you endorse an activity, what exactly are you certifying? Does that endorsement affect academic attendance?” |
| Course instructors | “How do you record attendance? What evidence do you accept for approved activity? Who can require you to change it?” |
| Teaching assistants | “Do you record or maintain attendance in your courses? Who can correct it? Is there an audit trail?” |
| HoDs | “Which extracurricular absence decisions reach the department? When do you intervene?” |
| Academic Office administrators | “Does ERP support authorised absence, attendance correction, bulk roster import or faculty notification? Who owns the authoritative record?” |
| Student Affairs administrators | “What exactly does event approval mean? Do you approve individuals? Do you send rosters anywhere academically?” |
| IT administrators | “Which systems hold registration, timetable and attendance data? Are APIs/workflows available for authorised integrations?” |
| Lambda developers | “What current Dashboard/AIMS integrations exist? Has attendance/leave/OD ever been requested, prototyped or deliberately excluded?” |

Each interview should also ask for a counterexample where the existing process worked perfectly and a case where no formal approval was needed.

**53. Student survey structure.** The Google Forms survey should collect programme/year/department at a non-identifying level; number and type of academic-hours extracurricular cases in the last two semesters; most recent case; activity category; whether event approval existed; whether the respondent contacted an instructor; channels used; whether a roster was involved; lecture/lab/quiz/exam conflict; outcome; ability to verify attendance; time/number of contacts; whether any request failed; and whether the respondent would have participated differently absent the academic conflict. Avoid asking “Would you use an OD app?” until the end, and treat that answer as weak evidence compared with behaviour.

**54. Community discussion posts.** A suitable Reddit post for r/IIT_Hyd would ask respondents to describe the **last real case** when an IITH club, Inter-IIT, sports, fest or institutional activity overlapped classes, including who approved the activity, who informed professors, whether a consolidated list existed, what happened to attendance/labs/quizzes and how the outcome was verified. It should explicitly ask for examples where no special permission was needed and request no personal names or private screenshots.

A short WhatsApp questionnaire should ask: “In your most recent class-time club/sports/Inter-IIT/fest activity: what was the activity, who approved it, whom did you personally contact, what happened to class/lab/quiz attendance, and how did you know the final outcome?” It should avoid collecting roll numbers or personal faculty details.

**55. Required supporting documents and screenshots.** Human-led validation should request redacted examples of the newest event-approval email/form; a 10+ participant roster; any Dean Students/Academic circular mentioning OD/on-duty/authorised absence; the faculty notification generated from such a case; screenshots of student and faculty attendance screens if participants are authorised to share them; an attendance-correction example; a post-event verified participant list; a rejected request; a late roster amendment; an Inter-IIT travel/permission letter; and any ERP help documentation. No private information should be retained.

**56. Complete evidence register.**

| ID | Finding | Source/date | Author category/type | Classification | Corroboration / contradiction | Confidence / limitation |
|---|---|---|---|---|---|---|
| E01 | FIC-SA approves/coordinates club events/fests | DoST, current | Institution | Officially confirmed | Consistent with 2021 manual | Very high citeturn290258search1 |
| E02 | Academic Office manages official records and ERP/MIS | IITH Academics, current | Institution | Officially confirmed | — | Very high citeturn999398search4 |
| E03 | No Senate minimum attendance; up to 10% instructor weight | 2022 official handbook | Institution | Officially confirmed | 2026 copy matches | Very high citeturn927496search4 |
| E04 | Same attendance text in 65th-Senate 2026 copy | Aug 2026 | Search-indexed handbook copy | Directly observed / provenance unverified | Matches official 2022 text | High for text, Moderate for authority citeturn360661search0 |
| E05 | Make-up of in-semester evaluations at instructor discretion | 2026 handbook copy | Handbook copy | Directly observed | Consistent with baseline 2022 | High for continuity, Moderate provenance citeturn887814view0 |
| E06 | 2020 instructors could choose 0–100% policy if announced | RTI 2020 | Institution | Historical | Explains present variation | High historically citeturn927496search3 |
| E07 | 2026 student says attendance depends on professors | Reddit Jun 2026 | Anonymous/current-style student | Reported practice | Multiple Reddit/reviews agree | Moderate citeturn801933reddit5 |
| E08 | 2026 first-year report: some 0%, some 75% | Reddit Apr 2026 | Self-described student | Reported practice | Corroborates instructor variation | Moderate citeturn801933reddit6 |
| E09 | 2026 MTech report: many profs do not take attendance | Reddit Sep 2026 | Self-described student | Reported practice | Corroborates variation | Moderate citeturn486066reddit11 |
| E10 | 2024 Civil review says professor-dependent attendance | Collegedunia Nov 2024 | Student reviewer | Secondary/firsthand-claimed | Matches Reddit | Moderate citeturn723171search0 |
| E11 | Shiksha review says no compulsory institute attendance; marking by professor | Shiksha | Student reviewer | Reported/secondary | Matches policy | Moderate citeturn723171search3 |
| E12 | Current Gymkhana structure and councils | Gymkhana | Institution/student body | Officially confirmed | — | Very high citeturn297939search0turn297939search5 |
| E13 | Cultural secretary coordinates inter-collegiate/Inter-IIT activities | Constitution | Institution/student body | Officially confirmed | — | High citeturn297939search6 |
| E14 | Elan & nVision 2026 officially recognised | IITH event/press | Institution | Officially confirmed | — | Very high citeturn487548search5turn487548search11 |
| E15 | AIMS is integrated with LDAP and used institutionally | Computer Centre | Institution | Officially confirmed | ERP procurement corroborates | Very high citeturn999398search0turn999398search8 |
| E16 | Legacy AIMS data were to migrate to ERP | 2021 corrigendum | Institution | Historical official | — | High citeturn999398search8 |
| E17 | 2026 biometrics are employee attendance | IITH tender Oct 2026 | Institution/procurement | Officially confirmed | Corrects student-biometric inference | Very high citeturn486066search10 |
| E18 | OCS has central session-attendance tracking using email/ID scan | OCS policy | Institutional artefact | Directly observed | Shows technical precedent only | Moderate–High citeturn486066search2 |
| E19 | Dashboard is actively distributed in 2026 | Google Play/App Store | Public app stores | Directly observed | GitHub active too | High citeturn400863search1turn400863search2 |
| E20 | Current app descriptions omit attendance/OD | App stores | Direct observation | Directly observed | GitHub older backend also omits it | High for published scope citeturn400863search1turn589395view1 |
| E21 | AIMS Helper generates timetable from AIMS registration | GitHub | Public repository | Directly observed | — | Very high citeturn589395view2 |
| E22 | Lambda publicly identifies as IITH software-development club | GitHub/site | Student organisation | Directly observed | LinkedIn corroborates | High citeturn290258search6turn487548search3 |
| E23 | Student software projects include QR event attendance | LinkedIn student project | Student profile | Reported project | Not institute deployment | Moderate citeturn487548search2 |
| E24 | WhatsApp used by at least some clubs/communities | Public club page | Student club | Directly observed | Admissions communities corroborate general use | Moderate citeturn274743search9turn274743reddit96 |
| E25 | Lambda advertises Discord | GitHub | Student club | Directly observed | Private contents inaccessible | High citeturn274743search0 |
| E26 | Current Academic Forms include PG/PhD casual leave | IITH | Institution | Officially confirmed | Form scope itself broader/older | High citeturn999398search1turn999398search9 |
| E27 | Historical Academic Affairs candidate proposed grievance tracking | Lexicon 2017 | Student publication | Historical / Proposed | Not attendance-specific | Moderate citeturn297939search1 |
| E28 | Current software environment includes DTX | IITH DTX | Institution | Officially confirmed | — | High citeturn999398search6 |
| E29 | No public bulk roster-to-course-to-faculty workflow found | Cross-source negative finding | Research synthesis | Unverified | Requires primary validation | Moderate |
| E30 | No public automatic extracurricular OD rule found | Cross-source negative finding | Research synthesis | Unverified | Multiple official searches failed to locate one | Moderate–High, not proof of absence |

**57. Complete source references and direct links.** The most load-bearing sources are the current Dean Students/FIC-SA page (`https://dost.iith.ac.in/office.html?id=student-activities`), the IITH Academic Office (`https://iith.ac.in/academics/`), Academic Forms (`https://iith.ac.in/academics/forms/`), the official 2022 Academic Handbook on the Gymkhana domain, the current Gymkhana constitution (`https://gymkhana.iith.ac.in/documents/gymkhana%20constitution.pdf`), the 2021 ERP corrigendum (`https://www.iith.ac.in/assets/files/tenders/ERPIITH-Corrigendum.pdf`), the 2026 biometric tender on IITH’s tender site, Lambda’s GitHub organisation (`https://github.com/LambdaIITH`), the Dashboard Android repository (`https://github.com/LambdaIITH/IITH-Dashboard-Android`), the backend (`https://github.com/LambdaIITH/iith-dashboard-backend`), and AIMS Helper (`https://github.com/LambdaIITH/AIMS-Helper-Chrome`). Their substantive findings are cited throughout. citeturn290258search1turn999398search4turn927496search4turn297939search7turn999398search8turn486066search10turn400863search0turn589395view0turn589395view1turn589395view2

The 2026 65th-Senate handbook copy is publicly indexed at `https://fliphtml5.com/ilmuf/Academic-Handbook_65-senate-_30-7-26/23/`; because it is not hosted by IITH, it is used only as corroborating evidence rather than as an independently authoritative publication. citeturn360661search0turn887814view0

### Mandatory final verdict

| # | Question | Direct conclusion | Classification / confidence | Sources | Remaining uncertainty / validation action |
|---|---|---|---|---|---|
| 1 | Does IITH actually have an extracurricular attendance approval process? | **No institute-wide process could be publicly verified.** Event approval exists; an academic-attendance bridge was not found. | Official event approval + Unverified attendance process / Moderate–High | citeturn290258search1turn360661search0 | Ask Student Affairs, Academic Office and recent organisers for one real case and artefacts. |
| 2 | Official equivalent of OD/duty leave? | **Not publicly verified for ordinary extracurricular participation.** | Unverified / Moderate–High | citeturn927496search4turn999398search1 | Request current circulars containing OD/on-duty/sports/cultural leave. |
| 3 | Do students need permission letters? | **Sometimes formal leave/activity documentation exists, but no universal extracurricular permission-letter requirement was found.** | Conflicting scope / Moderate | citeturn999398search9turn290258search1 | Collect last five real participant cases. |
| 4 | Who approves those requests? | Event approval: FIC-SA/Student Affairs; academic accommodation: course/academic authority depending on issue. | Officially confirmed / High | citeturn290258search1turn887814view0 | Verify whether Dean Students or HoD participates in current roster cases. |
| 5 | Does approval guarantee attendance? | **No public rule says so.** | Unverified negative finding / High | citeturn360661search0turn887814view0 | Obtain any contrary internal circular. |
| 6 | How do lecturers know which students participated? | **Unknown publicly.** | Unverified / Low | — | Ask organisers/instructors to show redacted notification artefacts. |
| 7 | Do lecturers need to know? | For course-level attendance/make-up decisions, instructors logically need enough evidence to decide, but no central notification rule was found. | Inferred / Moderate | citeturn887814view0 | Ask instructors who authorises changes. |
| 8 | Who modifies attendance records? | **Not publicly established institute-wide; likely instructor/course-side where attendance is locally maintained.** | Inferred / Low–Moderate | citeturn360661search0 | Inspect authorised faculty/TA screens and audit rules. |
| 9 | How do lecturers ordinarily record attendance? | **Varies; some do not record it. No dominant institute-wide method was verified.** | Corroborated practice / Moderate | citeturn801933reddit5turn801933reddit6turn486066reddit11 | Sample 20 courses across departments. |
| 10 | Is attendance software currently used? | Employee attendance software definitely is; classroom attendance software is not publicly verified institute-wide. | Official + Unverified distinction / High | citeturn486066search10 | Ask ERP administrators for classroom attendance module documentation. |
| 11 | Can students view their attendance? | **Possibly in some ERP context, but not reliably confirmed by official public documentation.** | Secondary report / Low–Moderate | citeturn486066search8turn486066search5 | Screenshot authorised student ERP account from volunteers. |
| 12 | Can coordinators submit bulk requests? | **No public evidence of a formal bulk academic request mechanism.** | Unverified / Low | — | Ask major fest, Sports and Inter-IIT coordinators. |
| 13 | How are multi-department requests handled? | **Unknown.** | Unverified / Very low | — | Reconstruct one 50-person real case end to end. |
| 14 | How is actual participation verified? | **No institute-wide extracurricular-academic rule found.** OCS has its own ID/email verification in another context. | Unverified + counterexample / Moderate | citeturn486066search2 | Request event post-verification lists. |
| 15 | Centralised or decentralised? | **Academic treatment is materially decentralised at instructor/course level; institutional systems are centralised for records.** | Officially confirmed / High | citeturn999398search4turn360661search0 | Verify whether any central authorised-absence layer exists. |
| 16 | Manual, digital or hybrid? | **The institution overall is hybrid; the extracurricular-attendance bridge is unknown.** | Inferred / Moderate | citeturn999398search4turn400863search1 | Map actual artefacts in recent cases. |
| 17 | What existing software addresses requirements? | ERP/MIS, AIMS, LDAP and Dashboard address parts of identity/academic/campus workflow; none publicly shown to provide end-to-end extracurricular attendance approval. | Directly observed / High | citeturn999398search0turn999398search4turn589395view2turn400863search1 | Obtain internal module inventory. |
| 18 | What problems are independently established? | Policy/process opacity, instructor variation and separation of activity approval from academic authority. | Official + Corroborated / High | citeturn290258search1turn360661search0turn801933reddit6 | Measure whether these cause actual harm. |
| 19 | Who experiences those problems? | Potentially students, organisers, instructors and administrators; strongest public evidence is student-facing uncertainty/variation. | Inferred / Moderate | same | Interview all sides on same cases. |
| 20 | How frequently? | **Unknown; no defensible rate found.** | Unverified / Very low | — | Survey after workflow reconstruction. |
| 21 | How serious? | **Unknown.** | Unverified / Very low | — | Quantify missed marks, denied participation, time spent and disputes. |
| 22 | Primarily policy problems? | Entitlement to attendance/accommodation and authority are policy questions. | Inferred / High | citeturn360661search0turn887814view0 | Ask Senate/Academic Office whether standardisation is desired. |
| 23 | Primarily communication problems? | Roster-to-instructor notification may be one, but is not yet independently established. | Hypothesis / Low | — | Trace messages in real bulk cases. |
| 24 | Primarily software problems? | None is yet conclusively established as software-rooted. | Unverified / Moderate–High | citeturn999398search4turn400863search1 | Determine whether ERP already supports needed functions. |
| 25 | Genuine opportunity to build software? | **Possible, but not sufficiently validated.** | Inferred / Moderate | cross-source synthesis | Require repeated high-volume pain evidence. |
| 26 | Would modifying an existing system be preferable? | **Yes, if the workflow is confirmed**, because ERP/AIMS already own academic data. | Inferred / High | citeturn999398search4turn999398search8 | Feasibility discussion with Academic Office/IT. |
| 27 | Smallest useful solution? | A published SOP plus standard authenticated roster/email workflow; optionally a Form/Sheet pilot before system integration. | Proposed / Moderate | evidence synthesis | Test on one high-volume organisation. |
| 28 | What assumptions remain unvalidated? | Frequency, bulk volume, central roster existence, faculty notification method, attendance edit rights, student visibility, post-verification, appeals, current ERP capability. | Unverified / High certainty that these are gaps | — | Primary research plan above. |
| 29 | Evidence that would justify proceeding? | Repeated, independently corroborated cases across multiple organisations showing manual duplication, delays/errors, academic harm, stable policy authority and no adequate ERP capability. | Proposed decision criterion / High | — | Collect process artefacts and timing data. |
| 30 | Evidence that would justify abandoning? | Requests are rare; local instructor handling works well; activity approval intentionally confers no central entitlement; or ERP already solves the workflow adequately. | Proposed decision criterion / High | — | Search actively for these counterexamples during interviews. |

**Final recommendation: Conduct additional primary research before development.**

The evidence does not justify describing IITH as having a broken “OD system”, because a standard institute-wide extracurricular OD system has not been publicly demonstrated at all. The strongest present finding is a **governance and information-interface question**: Student Affairs clearly approves student activities, while course instructors retain documented discretion over attendance and missed in-semester evaluation, and public evidence does not reveal how the two domains are joined in actual high-volume cases. citeturn290258search1turn360661search0turn887814view0

A new standalone attendance platform would therefore be premature. If primary research confirms recurring bulk-roster and notification pain, an ERP-connected or existing-system extension would be institutionally more coherent than creating a parallel system of record. If primary research instead shows that such conflicts are infrequent, efficiently handled by email/instructor discretion, or already supported by an internal ERP function, the correct decision would be **not to build a new product**.