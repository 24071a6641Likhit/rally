### Prepare a problem and a running development environment

Begin with one campus task rather than a list of technologies. Before arriving, spend a few minutes describing a familiar request in terms of the steps somebody takes. You might notice that a volunteer signs up through one channel, receives instructions through another and has no lasting record of an assignment. The task you choose should be small enough to demonstrate with fictional people and realistic sample states.

Use the [GitHub guide to writing a README](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) to plan your project handoff. It is the supplied event resource and can help you organize the purpose of the project, how another person gets started and where to find important information. Apply the guidance to your own stack instead of copying a setup sequence that does not describe your application.

Prepare one development laptop per team. If you already have a working environment for your preferred language, framework or local application toolkit, check that you can start a small project with it. Choose a storage method you understand, such as a sample data file, a local database or temporary application state. If you choose temporary state, tell reviewers that records reset when the process stops. Do not depend on actual institute credentials.

Bring a small synthetic dataset you can adjust during the day. It might include a few fictional users, equipment slots or assignments. Keep the initial version recoverable so you can repeat the demo from its beginning. You can bring sketches or a previous project if you credit the reused material and explain the work added during the sprint.

### Beginner route: build from a five-line project brief

If you have not built a complete application before, use the following five-line brief to choose a manageable scope. Write each response in plain language.

1. Who needs help?
2. What are they trying to do?
3. How do they perform the task today?
4. Where does the handoff or decision become unclear?
5. What specific working result will your prototype demonstrate?

Here is a filled example for a fictional equipment service. The user is a student preparing a club presentation. Their task is to request a projector for a particular time. The current process requires a message to a handler and a separate check for the outcome. The uncertainty is whether receiving a reply means the item has been reserved. The prototype will demonstrate a request reference that changes from pending to confirmed after a mock handler allocates a sample slot.

Check the scope by asking whether another person could carry out the central demonstration in approximately two minutes. If the description requires several offices, actual institute authentication or access to a production inventory, choose one interaction and represent the others with labeled synthetic information.

Begin by drawing the three most important moments: choosing or entering the task, submitting the relevant information and seeing the result. Implement the smallest route that makes the result appear based on the input. Add the intermediate handler action if it is part of the problem. Then create one unsuccessful example and ensure the result remains understandable.

If your strongest skill is design or research, document the user task, prepare the sample scenarios and test labels and instructions. A teammate with development experience can implement the working state changes. If you are working alone, select a familiar tool that lets you demonstrate those changes within the available time. A clickable mockup can communicate a concept, but reserve time for a functioning task rather than stopping at a design presentation.

### Experienced route: map decisions, dependencies and state

If you have already built prototypes, make the sprint a focused exercise in reducing complexity. Instead of starting with a broad architecture, map the transitions in the one journey you intend to demonstrate. Identify which party initiates the task, what information is transferred, which decision changes the state and what the requester sees afterward.

For equipment lending, sample states might be available, requested, confirmed and unavailable. Define what causes each transition in your own prototype. For example, a pending request does not automatically reserve a slot unless your mock policy explicitly models that behavior. Decide how simultaneous claims are represented. You do not need to implement an enterprise reservation service, but your demo should not contradict the rules you chose for the simulated workflow.

For volunteering, sample states could be unassigned and assigned. A changed assignment may require an update to the same record rather than the creation of an unrelated one. Determine which fictional role is allowed to make that change in the sample mode. Keep the role behavior readable enough to explain without claiming that it models actual institute authorization.

Identify every dependency that could prevent the reviewer from completing the task. This includes external APIs, paid accounts, seeded databases and undocumented environment variables. If the main journey requires payment or credentials, implement a local sample mode with equivalent visible behavior. If a dependency is optional, make that clear and test the project without it.

Use a short test record for each significant transition. Confirm that the expected result appears for both the requester and handler. Then deliberately invalidate one condition partway through a request. Your test should demonstrate the failure rather than simply describe what you expect to happen.

### Worked example: projector availability, request and confirmation

Use a fictional projector inventory to practice the student-services challenge. Begin with three slots for the same item, Projector P-01:

- Thursday, 14:00–15:00: available.
- Thursday, 16:00–17:00: available.
- Friday, 14:00–15:00: unavailable.

Create a fictional student, Mira, and a sample handler. Make the initial availability list easy to understand. Give Mira a small form containing the item, chosen slot and purpose. In this example, her purpose is a fictional media club practice session. No institute login or real student ID is necessary.

Walk through the known-good case. Mira chooses Thursday 14:00 and submits her request. The system creates a fictional request reference EQ-101 with pending status. The handler opens that record, sees the relevant item and time and confirms the allocation. The application marks EQ-101 confirmed and the slot unavailable to another borrower. Mira reopens her reference and sees P-01, Thursday 14:00 and the confirmed status.

The outcome has two independent checks. The student-facing view shows the confirmation, and the underlying sample request record contains the same reference, slot and state. If the handler has not made a decision, the student should not see the confirmed state. This gives you a simple test for distinguishing submission from approval.

Now reset the sample environment before running a failed attempt. While Mira has the Thursday 14:00 option selected, simulate the slot being taken by a different fictional request. When she attempts to submit, show that the selected option is no longer available. Preserve her equipment choice and purpose, and display the remaining Thursday slot.

Mira selects Thursday 16:00 and submits again. In this alternative demonstration, the service creates EQ-102 pending; the handler approves it and the new slot becomes unavailable. Verify that EQ-102 refers to 16:00 and that no request for Mira was created at 14:00 during the rejected attempt.

For a small prototype, you can trigger the changed availability through a controlled test state instead of implementing actual concurrent users. Label this simulation in the walkthrough. A real deployment would require the equipment office to determine availability, eligibility and conflict-resolution decisions. The prototype only demonstrates an information flow and the chosen sample behavior.

### Worked example: keep a volunteer assignment connected to its sign-up

Prepare a fictional club event with two sample tasks:

- Display-board setup, 14:00–15:00, one volunteer needed.
- Information table preparation, 16:00–17:00, one volunteer needed.

Create a fictional volunteer called Ravi who is available between 14:00 and 17:00 and prefers setup. Create another volunteer, Noor, who is available only before 13:00. Use fictional accounts and labels throughout the demo.

Ravi opens the volunteer sign-up, enters his availability and interest and receives reference VOL-201. The interface says that his offer has been received but that he has not been assigned a task. The mock organizer opens the unassigned list and finds Ravi's entry.

The organizer selects display-board setup and adds an illustrative reporting instruction, such as meeting at the sample board-preparation area. The prototype updates VOL-201 rather than creating a disconnected record. Ravi checks the reference and sees the assigned task, time and reporting instruction.

Test an assignment update. Suppose the organizer decides to move Ravi to information table preparation in the example scenario, and the original task becomes available. Update the same record to show the new task and confirm that the earlier assignment no longer appears as his current responsibility. If the prototype records a change history, check that it distinguishes old and current entries.

Next, sign in with the fictional volunteer already prepared for the unresolved case. Noor submits an offer and receives VOL-202. Neither task matches her availability. The mock organizer leaves her unassigned; the volunteer view displays the unresolved state rather than a misleading success message. The sample list should still show the received offer so that it has not been lost.

Check three results: every received offer has a reference, each assigned volunteer can find the current responsibility, and an unresolved offer stays visible. These checks address the problem of information disappearing between sign-up and allocation. They do not require a messaging integration, a real student roster or an automated reminder service.

### Make user tests short enough to act on during the sprint

For the 11:00 working-path session, choose a task someone outside your team can attempt without learning your design vocabulary. For the equipment example, try: find a projector for the fictional Thursday meeting, submit a request and determine whether it is confirmed. Avoid telling the tester which menu opens the form.

Observe what the tester actually does. Note whether they choose the correct date, distinguish available and unavailable options and locate the request status. If they pause before submitting, ask what they expect the button to do. This can reveal a misunderstanding that would remain hidden during a guided demonstration.

Compare the prototype with a pretend manual workflow based on the same synthetic task. Give the tester a fictional instruction note and a pretend message history. Ask them to identify the current status in each version. This comparison does not prove that the prototype improves the real campus process, but it helps expose whether your proposed information arrangement is clearer.

Bring one observation to the 14:00 mentor review. For instance, a tester completed the request but assumed it was confirmed because the confirmation heading was ambiguous. You could change the heading to Request received, display the pending status and tell the user how to reopen the reference. Ask a new tester to interpret the revised outcome.

Experienced teams can compare a small set of observations across versions: whether the task finishes, where a tester needed assistance and whether they accurately describe the final state. Avoid claiming broad usability improvements from a single participant. Report what was observed in your short sprint tests.

### Use a reusable worksheet for decisions and evidence

Copy this worksheet into your project notes for each important scenario. Use it at problem framing, mentor review and the final handoff.

- Project and scenario identifier.
- Intended user and the task.
- Existing handoff difficulty.
- Starting fictional data and account role.
- Action the tester attempts.
- Expected interface and data result.
- Observed interface and data result.
- Whether assistance was needed.
- Decision or change to make.
- Retest and expected outcome.
- Limitation to report.

A filled illustrative worksheet might look like this:

- Scenario: equipment-conflict-02.
- User and task: fictional student seeking a projector for Thursday.
- Difficulty: selected slot becomes unavailable before submission; student should be able to recover.
- Starting data: P-01 at Thursday 14:00 and 16:00, both available; student sample account.
- Action: choose 14:00, enter purpose, simulate the slot becoming unavailable, submit.
- Expected: explain the changed availability, preserve the purpose and offer 16:00.
- Illustrative observation: application explains that 14:00 is unavailable but resets the purpose field.
- Assistance: tester asks whether they need to enter the reason again.
- Decision: retain form input when only the selected slot changes.
- Retest: original purpose remains after a different slot is selected; resulting request references 16:00 only.
- Limitation: the competing reservation is simulated; live campus availability is not connected.

Use a separate entry for the clean checkout. Record the environment and whether the reviewer could follow the setup guide without asking a developer for missing instructions. A short, accurate failure note is more useful than a checklist marked complete before the test took place.

### Resolve common implementation and handoff problems

**The user submits a request but cannot find it afterward.** The observable symptom is a success message followed by a view with no reference or status. Your prototype may create a record without exposing a way to retrieve it. Link the result to the stored sample reference or provide a clear route to a request list. Submit a fresh request, leave the completion view and check that the same record can be reopened.

**The student thinks a pending request is confirmed.** The status label or visual emphasis may be ambiguous. Change the explanation so the interface distinguishes received from approved and identifies the next decision. Ask a new tester to describe what has happened before the handler acts. The change is successful if they can correctly explain that allocation has not yet occurred.

**An unavailable slot still appears selectable.** The displayed data may reflect an older availability state. Recheck availability at the stage when your sample application accepts the request, and explain the result to the user. Run the controlled conflict scenario. Confirm that the original fields are preserved, no invalid allocation exists and the chosen alternative is reflected in the final request.

**The organizer changes an assignment but the volunteer sees the old task.** The two views may be reading separate sample lists or outdated state. Connect each view to the same record or update mechanism. With the fictional volunteer and organizer accounts, change one task and revisit both views. Verify that they show the same current task and reference.

**The application runs only on the developer's laptop.** A dependency, local path or configuration value may be missing from the setup instructions. Ask another team member to work from a fresh project checkout and record the first failing step. Document the required version, dependency or sample configuration, then repeat the clean setup. Remove the assumption that a private local file already exists.

**A paid or protected service cannot be accessed by the reviewer.** The project may be depending on the original developer's account. Supply a local sample mode that lets the reviewer perform the main task without that dependency. Explain which behavior is simulated. Check the entire workflow with the production credential absent rather than testing only the initial screen.

**The demonstration starts with data left from a previous test.** The initial conditions may be different from those described in your walkthrough. Provide a documented reset or seed process and use an isolated fictional dataset. Reset twice and run the known-good path each time. Verify that request identifiers, initial availability and expected outcomes are understandable even if identifiers are dynamically generated.

### Prepare a README that supports a real clean checkout

Use the [GitHub README guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) as a reference for organizing your project documentation. Put the intended user, task and project scope near the top. Explain which details are synthetic and which real institutional decisions remain outside your prototype.

Include the prerequisites and the exact project entry point. Provide the setup sequence in the format appropriate to your stack. Describe how to load or reset the sample data, enter any documented fictional accounts and execute a successful and rejected or unresolved scenario. State what the reviewer should observe at each endpoint.

List third-party libraries, templates, assets and any earlier project material. Describe the contributions made during the sprint and identify known limitations. If the sample mode behaves differently from a proposed live deployment, describe that distinction before the reviewer begins testing.

At the 16:45 demo and handoff, show the shortest working path and how the reviewer can repeat it. Make the setup check before the presentation instead of attempting it for the first time while the reviewer watches. If something remains unresolved, disclose the exact failure and the part that does work.

### Keep this final sprint checklist beside your laptop

Use these checks in the last development block:

- One clearly described campus task and intended user.
- Team size within the allowed one-to-three range.
- Synthetic records and sample accounts only.
- One complete working path from entry point to observable result.
- One rejected or unresolved example with a clear outcome.
- Relevant conflict or handoff recovery tested.
- Student and handler views consistent where applicable.
- Local sample mode available if paid or protected services would block review.
- Known limitations and the boundaries of real campus decisions documented.
- README tested from a clean checkout.
- Reused material credited and sprint contributions explained.
- Repository, short project summary and working walkthrough ready for upload by 18:00 IST.

During review, connect each piece of evidence to the rubric: the identified need demonstrates usefulness; the working journey demonstrates implementation; an independent task test helps establish usability; and the clean checkout supports handoff. Consult the Sprint check-in and mentor desk for questions about event procedure or the presentation of unresolved limitations.
