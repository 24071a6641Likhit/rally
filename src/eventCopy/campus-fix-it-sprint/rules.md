### Check eligibility and prepare for the sprint

Campus Fix-It Sprint is open to campus students participating alone or in teams of two or three. The in-person event takes place at the Innovation Hub, with a capacity of 72 participants and activities from 10:00 until 18:00 IST. Check the Rally listing for the applicable event date and registration deadline.

You are welcome to participate in development, design or research. The supplied brief does not require every participant to have programming experience or to take on a particular role. However, bring a project scope and a technology setup that at least one team member can run. At registration, choose the role that interests you. The question asking you to describe a campus task and the person who performs it today is optional.

If you plan to work in a team, keep it within the maximum of three members. Confirm membership before the day where possible. If a teammate becomes unavailable or you need to ask about changing a roster, consult the Sprint check-in and mentor desk. The event brief does not establish additional roster-change penalties, a substitute system or a mechanism for exceeding the team limit.

Bring one development laptop per team and confirm that your local environment runs before check-in. You may bring additional equipment that helps your team work, but do not assume any unlisted equipment or service will be provided. Prepare synthetic example data rather than relying on access to a real institute system.

### Check in and keep the problem scope understandable

Check in at the Innovation Hub with your teammates. At the 10:00 problem-framing session, identify one user, one task and the difficulty the prototype will address. Prepare a short problem statement and ask another group to explain it back to you. This helps establish whether the intended user and outcome are clear.

You may choose student services, club operations or wayfinding as a starting point. The important expectation is a working prototype for a campus workflow, not an implementation of every possible campus task. Identify the part of the workflow you intend to demonstrate and distinguish it from any surrounding process that you only describe.

For example, an equipment reservation application can demonstrate how a fictional student and handler exchange information. It must not present simulated availability as live campus inventory. An assignment prototype can show a fictional organizer selecting a volunteer for a task, but that does not mean you hold authority to make real event staffing decisions.

Ask the mentor desk if you need clarification about the scope of a project or how to present a limitation. During the first working-path session at 11:00, focus on building a route that starts with a believable input and ends in an observable outcome. The afternoon and final review are designed around that working route.

### Use synthetic records and respect the boundaries of the real workflow

The data requirement is to use synthetic records throughout the demo. Do not expose real student IDs, rosters, institute credentials, account tokens, private screens or other real student records in your submission. A campus-inspired problem can be represented without duplicating information about actual individuals.

For an equipment request, invent borrowers, equipment records, dates and slots. Use obvious fictional identifiers and mark the environment as simulated. For a volunteer workflow, create fictional names, sample assignments and availability. For a wayfinding prototype, use example locations or clearly labeled illustrative route data if you cannot establish current access information.

When researching a workflow, describe what a user typically needs to accomplish without publishing private records. If you interview a teammate about a difficulty, use the relevant insight rather than publishing their account details or collecting an unnecessary roster.

Make sure synthetic data remains synthetic across every part of the project, including screenshots, databases, application logs and walkthrough examples. A database containing fictional names but real institute identification numbers does not satisfy the purpose of this requirement.

If a proposed real-world feature requires access to an institute office or external service, identify it under limitations. Explain whose approval or participation would be needed. For instance, an equipment office would need to establish the genuine approval criteria and availability source. Your prototype can demonstrate how a fictional decision is recorded without claiming to implement that office's actual policy.

### Credit reused materials and disclose earlier work

Credit libraries, datasets, templates, assets and prior work that you reuse. Include those credits in the README alongside a description of the components your team developed during the sprint. Document who contributed to the relevant parts, especially if responsibilities were divided across interface design, application logic and documentation.

If you start with an earlier application, explain what was present and what you changed. A pre-existing request form may provide a useful starting point, while the new prototype adds a handler view and a way for the student to discover the outcome. Avoid representing the entire older application as work completed during the sprint.

Use only material you have permission to reuse and retain any attribution required by the relevant terms. An external dataset may have been publicly accessible yet still be unsuitable for this demo if it contains real student information. Use synthetic records instead. An interface template may be suitable if its permitted use is consistent with the project and you credit it appropriately.

A design mockup is acceptable for explaining an interface, but the scored demonstration also needs one task that actually works with believable sample data. If you include conceptual screens, identify them clearly. Do not make a nonfunctional navigation control look like a completed transaction during the reviewed workflow.

### Build a complete journey with an honest result

The core sprint expectation is a reviewable working path. It should be possible to begin with the intended task, carry out the necessary action and observe the resulting state. In a workflow with two roles, show what information moves between them.

An illustrative borrowing application might accept an equipment request and display a pending status. If a mock handler then approves it, the prototype should change that request to a confirmed state and show the actual allocated slot. If approval is not implemented, label the status accurately and explain that the remaining decision is outside the prototype's current scope.

Include at least one known-good example and one rejected or unresolved example. Document the expected outcomes and how to reset the sample data. For an application that has a seeded database, list the fictional accounts and roles that a reviewer needs to use.

Your example should include a route where a slot becomes unavailable partway through the process where booking availability is relevant. Let the requester choose another option without losing information they already supplied. This is a practical demonstration of a workflow that responds to changing conditions, not a requirement that every unrelated project implement an equipment calendar.

For a volunteer project, a corresponding unresolved example might be a person whose availability does not match any remaining task. The organizer should see that the request remains unassigned, and the volunteer should not receive a false message that an assignment exists.

If your application cannot perform a real action, label the simulated outcome. A reviewer should be able to distinguish a working local state change from a promised institutional integration. Use the demo to establish what exists now, not to claim evidence for planned functionality.

### Work considerately during testing and mentor review

The event uses a shared development venue. Keep equipment and workspaces accessible to the people using them, and coordinate testing with teammates or other participants who agree to help. Use only designated fictional accounts during the review. A request to demonstrate an application is not permission to open somebody's real account or copy their information.

During the 14:00 mentor review, show the current working prototype and identify your largest unresolved assumption. You can ask whether the task is narrow enough, whether the interface communicates the outcome or whether a particular technical issue makes the demo difficult to review. Use the feedback to prioritize the remaining build time.

When testing an interface, give the participant a task without narrating each click. This is helpful advice, not a separate eligibility rule. If the tester cannot locate the next action, observe the problem and consider a revision. If you need to intervene so the demonstration can continue, make a note of where and why you helped.

Prepare for the final review by maintaining an accurate record of limitations. An unfinished feature does not become implemented because its screen is polished. If you have time only to complete one route, choose that route and explain what has been excluded.

### Make your repository and demo independently accessible

The required submission includes a repository with setup instructions, a brief summary of who the prototype helps and a walkthrough of one working campus task. Include the known limitations and sample data needed to review it. The repository must be accessible to the intended reviewers; check the applicable submission instructions rather than assuming that the supplied brief requires a particular publicity setting or hosting provider.

A local build is acceptable. You do not have to deploy the software to a public web service. Before the final demonstrations, verify that a clean checkout can be set up using the documented steps. If a paid service or credentials are otherwise required, provide a local sample mode that allows the reviewer to complete the main task.

For a project using a seeded database, describe how to create or reset the sample records and identify any fictional login roles. Use sample accounts rather than production credentials. A reviewer should be able to see the student and handler sides of the example without needing access to a real campus service.

The [GitHub guide to writing a README](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) is a reference for structuring the handoff. Include prerequisites, dependencies and the exact entry point. Explain the expected result of the short walkthrough and how to return the application to its starting state.

At 16:45, the demo and handoff block begins. Present the working journey and show how a second person could run it. By 18:00, upload the repository and known limitations along with the required project information. Do not assume a late upload or a different submission channel will be accepted; ask the Sprint check-in and mentor desk about any difficulty with the stated handover.

### Understand the four scoring criteria

The sprint rubric consists of four weighted criteria. Use the weights to decide where your remaining development time will produce meaningful evidence.

- **Usefulness — 35 percent.** Does the prototype address a clearly identified campus task? If your project tackles a volunteer assignment, explain the information that is currently lost and how your chosen workflow makes it available. A collection of unrelated features is not necessarily more useful than one relevant solution.
- **Working implementation — 35 percent.** Can a reviewer complete the main workflow using the supplied data? Show the actual state change and observable result. If a button displays a confirmation but nothing happens in the application, improve that behavior before extending the interface.
- **Usability — 20 percent.** Does the interface clarify what the user can do next and what happened after the action? A tester should not have to ask whether a request was approved or merely received. Use clear labels, understandable status messages and appropriate recovery when something is unavailable.
- **Handoff — 10 percent.** Can a second team run or extend the project using the README? Demonstrate a setup that is not dependent on hidden configuration on your laptop. Include reproducible sample records and clear limitations.

The event offers showcase recognition for Best campus workflow and recognition for Best handoff. No cash award is specified. The configured certificate condition is Submitted project. An award or certificate is not a commitment to academic attendance, credits or adoption by a campus office.

### Handle realistic exceptions without inventing a new policy

**Case 1 — A member of your planned team cannot attend.** The eligibility rule permits individuals and teams of up to three. A smaller team can still work within the stated participation format. Adjust your project scope and ask the check-in desk if your existing registration needs a change. Do not fill the vacant role by entering a team exceeding three members or assume that the desk has an unlisted substitute policy.

**Case 2 — You discover real student details in the sample database.** The requirement is synthetic data throughout the demo. Replace the records with fictional equivalents and check related screenshots, logs, exports and public materials. If any real private material has already been exposed, address that appropriately and consult the event desk about the submission. Do not simply conceal the identifiers in one screen while leaving the underlying dataset unchanged.

**Case 3 — A loan slot becomes unavailable after the requester selects it.** Your prototype must accurately represent its sample availability and the result. Mark the chosen slot unavailable, preserve information such as the equipment and loan purpose, and offer another available option. Confirm the revised selection. The reviewer should be able to distinguish the rejected attempt from the eventual accepted request.

**Case 4 — Your external API is unavailable before the demo.** The brief requires a local sample mode if the main task depends on payment or credentials. Replace the relevant dependency in that mode with an obvious synthetic response or local sample service. Test the full workflow without the unavailable dependency and disclose what the mode simulates. Do not present the local response as proof that the external API worked.

**Case 5 — You developed a polished mockup, but the final workflow is not functional.** A mockup is permitted to explain the design, but the scored demo must include a working task with sample data. Select the smallest part that can function, demonstrate its actual outcome and document the conceptual parts separately. Ask a mentor which features to set aside if necessary.

**Case 6 — Another teammate cannot run the repository.** The handoff requirement includes documented setup and sample access. Ask the teammate to identify the first missing dependency or unclear instruction. Update the guide, remove reliance on private configuration and test again from a clean checkout. If a limitation cannot be fixed by submission, state it clearly.

**Case 7 — A prototype recommends a route through a closed doorway.** A wayfinding project should reflect the state in its sample route data and identify who would maintain that information in deployment. Update the example to show an alternate route or an unresolved instruction if no verified option exists. Do not claim that a simulated route establishes actual permission to enter a building.

**Case 8 — A working feature remains unfinished elsewhere.** The submission should demonstrate the functioning journey and include known limitations. For example, an organizer can assign a volunteer in the sample system, but automated notifications are not implemented. Show the volunteer retrieving the assignment directly in the prototype, then describe the missing notification behavior. Do not invent a penalty or assume that incomplete features make an otherwise eligible submission invalid; ask the mentor desk about any uncertainty.

### Confirm the submission before leaving the sprint

Before the final handoff, check the repository, README and sample dataset together. Make sure every step in your walkthrough has a corresponding implemented behavior. Run the known-good scenario and then the rejected or unresolved example. Verify that the status labels match the stored records.

Ask somebody who did not write the setup instructions to follow them without your assistance. If a step requires a private value, replace it with a documented sample configuration or local mode where applicable. Review credits and contribution notes. Confirm that fictional account details are the only reviewer credentials present.

Prepare a concise explanation of the problem, the user, the prototype's result and the boundary where a real campus decision would be required. Demonstrate the working path during the final review. Upload the required materials by 18:00 IST and direct unresolved questions to the Sprint check-in and mentor desk. Keep the version used in your review clear so that someone can reproduce the same outcome later.
