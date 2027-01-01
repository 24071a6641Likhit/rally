### Start with the campus task that keeps getting interrupted

A student needs a projector for a club meeting on Thursday. They find an old instruction message, ask a friend whether the equipment is available, send a separate request to the person who handles loans and then wait without knowing whether the reservation was made. At the next meeting, the club discovers that another group had requested the same equipment. The task itself is simple; the uncertainty comes from the handoffs. At Campus Fix-It Sprint, you will choose a problem like this and build a small working prototype that makes one important part of the process clearer.

The sprint is an in-person technical hackathon at the Innovation Hub, running from 10:00 to 18:00 IST. It is open to campus students working independently or in teams of up to three, with space for 72 participants. Development, design and research skills are all useful. You will define a user and a task, build a working route through your solution, test it with somebody beyond your team and demonstrate the result. By the end, you should have a reviewable repository, a walkthrough of one completed campus workflow and a record of what still needs work.

The goal is not to deliver an entire institute-wide application in one day. A useful sprint prototype could replace just the confusing equipment request described above. It might show fictional availability, accept a request, record a response from the person handling the request and let the student discover the outcome. You can explain the surrounding process without claiming that your project controls real campus equipment.

Bring a problem you have observed or can investigate, along with a software environment at least one person on your team knows how to run. The challenge becomes more manageable when you can describe progress as a completed task rather than a list of features or screens.

### Select one service, handoff or route to improve

The sprint offers three starting challenges. Choose the one that gives you an identifiable user and a problem you can explore with believable sample records.

**Student services:** Identify a recurring request, such as an equipment loan or an inquiry about a shared space. Pay attention to how the requester learns the current requirements, how the request is handled and what constitutes a meaningful outcome. A confirmation might be a message that a request has reached its destination, rather than approval of the request itself. Those are different outcomes, and a good prototype makes the distinction apparent.

**Club operations:** Look for information that gets lost between a discussion, a sign-up form and the list someone uses to assign work. A volunteer might register to help at an event but never see where they have been assigned. You can focus on providing the next person in the process with an actionable record and giving the volunteer a reliable way to find their assignment.

**Wayfinding:** Imagine a newcomer who knows a room number but not which entrance leads there. You could represent a few fictional destinations and routes, show a useful instruction and explain who would maintain the information in a real deployment. If a doorway is marked closed in the simulated dataset, the prototype might display an alternate route or explain that the suggested path is not available instead of showing outdated directions.

You can propose another everyday campus friction point if it fits the same purpose. Start with a task a user can attempt and finish. A project described as a comprehensive campus super-app is too broad to evaluate in a short walkthrough unless you choose one specific journey from it.

### Example: follow an equipment-loan request across two roles

Suppose a fictional student called Mira needs a projector for a Thursday club session. In your example, she starts by opening a borrowing guide and checking three sample slots. Each slot has an item, date, time and availability state. The prototype explains the relevant requirements using clearly fictional information rather than presenting them as institute policy.

Mira chooses the earlier Thursday slot and enters the purpose of the loan. When she submits the request, she sees a request reference and a status that says awaiting review. Her request has arrived in the mock equipment handler's list, but it has not yet been approved. That difference is visible from the student's side.

Switch to the sample handler account. The handler can see Mira's request and the fictional availability record. They acknowledge it and decide whether the slot can be allocated under your example rules. If the request is accepted, the sample system records that decision. Mira can reopen her reference and see the confirmed slot. In this approach, the meaningful result is not merely that a button was pressed: information has moved from the requester to the handler and back.

Now introduce a complication. Another fictional request takes the earlier slot while Mira is completing her form. The application should not continue to promise the unavailable slot. It can explain what changed and offer another available time while preserving her stated purpose. When she selects the later time, the confirmation should reflect that time, not the earlier one she first selected.

You do not need a complete catalogue, institutional identity integration or an actual equipment office to demonstrate this. Three sample slots, two believable roles and a few well-defined states can communicate the value of the prototype. In a real deployment, the equipment office would determine actual eligibility and allocation policy. Your demo should explain that boundary and leave no impression that a sample approval has reserved equipment on campus.

### Example: give a club volunteer an assignment they can find

Imagine a fictional campus exhibition seeking help with preparing display boards. A volunteer named Ravi indicates that he can arrive in the afternoon and is interested in setup. His name could otherwise be copied from a message into an organizer's list, then copied again when responsibilities are distributed. A mistake during either step might leave him without a task.

Your prototype can accept a synthetic sign-up and give Ravi a reference indicating that his offer has been received. The mock organizer sees an unassigned volunteer with the relevant availability and interest. They choose one of two sample tasks, assign it and add a short instruction describing where the volunteer should report in the fictional scenario.

Ravi checks his reference and sees the assigned role, reporting instruction and time. Once the organizer modifies the assignment, the volunteer can see the revised state. You may decide to show when that change occurred or provide a visible note explaining the new task. Both are illustrative design choices rather than mandatory sprint features.

Test a second volunteer whose availability does not match the displayed task. If the organizer cannot make a suitable allocation, the prototype should allow the volunteer to remain unassigned or display an unresolved state. Avoid inventing an assignment simply to make the walkthrough end with a success message.

This example differs from equipment lending because its key object is a responsibility rather than a physical resource. The handoff still needs to carry the right information to the next person. When you demonstrate the workflow, show the volunteer view, the organizer's decision and the resulting volunteer view. A reviewer can then assess whether the information gap has actually been closed.

### 10:00 — Frame a question that fits the day

Check in with your teammates at the Innovation Hub and identify the person your prototype serves. During the opening problem-framing session, write one sentence containing the user, their task and the present difficulty. For example: a student borrowing equipment cannot reliably distinguish a submitted request from an approved loan.

Talk to a teammate about the current process. Ask them to recall the steps they normally take or explain how they would approach the task. Do not assume the solution is a form just because a form is easy to implement. If the problem is uncertainty about the next step, a clearer status view may be more valuable than adding more fields.

Write a one-page problem statement that includes the current workflow, the handoff you have chosen and a concrete definition of success. Ask another team to explain your problem back to you before committing to the build. If they describe a different user or outcome, revise the statement. That quick check tests whether your idea is understandable outside your own group.

Decide which assumptions you can represent with sample records. You may know that two fictional loan slots can overlap, but you probably cannot know the actual policies of every campus office. Make the simulated decisions explicit so that your prototype can remain realistic without pretending to settle those policies.

### 11:00 — Build the shortest complete working path

The first working-path session is your opportunity to move from a description to an observable result. Create enough starting data for a user to attempt the task and see a change. For the equipment example, that might mean an available slot, a student request and a handler decision. For the volunteer example, it might mean an unassigned volunteer and a task that accepts an assignment.

Aim to have the main path working by lunch. If you have begun designing a dashboard with ten sections and none of them can record a request, narrow the project. Focus first on the entry point, the decision and the outcome. You can use a simple interface while developing the underlying workflow.

Choose what your user should see immediately after acting. A request reference and a clear status can prevent the uncertainty that originally motivated the project. Make it possible to return to the record, not merely observe a success message that disappears. If the application uses temporary state rather than persistent storage, explain that limitation and show what can be reviewed within the running session.

Assign someone to test the workflow without being told which control to select. In a solo project, ask a person from another team for a short independent test when an appropriate opportunity arises. Watch what they expect to happen after pressing the action button. Use that observation to decide whether the interface is doing enough to communicate the result.

### Work independently or share responsibilities with a small team

A solo participant can choose a concise problem and a familiar development tool. You might represent the request workflow in a local application with synthetic records, concentrating on the route from initial selection to the final status. Use the mentor session to get a second opinion on whether your scope is realistic.

In a two-person group, one member might focus on the user journey and interface, while the other builds the working state transitions and sample data. Both should understand how to start the application and execute the demo. A three-person team can add a focused research, testing or documentation role. These are suggestions, not required team structures.

If you are a first-time participant, you can contribute by tracing the problem, writing clear action labels, constructing sample scenarios or observing a user test. A small, well-tested change is more useful than a complicated component whose role nobody on the team can explain. If you have development experience, select technology that supports the team's existing skills and leave time for someone else to run your work.

Keep the interfaces between responsibilities clear. The person designing the request confirmation needs to know what the service returns when a request is pending or rejected. The person implementing the handler view needs to know what the student supplied. Agree on shared field names and example states before connecting separate pieces of work.

At registration, choose the role that interests you: Development, Design, Research or Any role. The form also gives you an optional opportunity to describe a campus task and the person who handles it today. You do not need to arrive with every design decision made.

### 14:00 — Use mentor review to challenge the biggest assumption

At the afternoon mentor review, show a running workflow rather than only a slide explaining the intended product. Identify the single unresolved assumption that most affects the result. For an equipment project, it might be whether the user understands the difference between request received and reservation approved. For a club project, it could be whether a volunteer can locate a changed assignment without contacting the organizer.

Ask the mentor to examine the main journey and help decide what to test or cut. If the assumption can be investigated through a short user test, prepare a neutral task prompt and give the tester a chance to act without instructions. Compare what they expected with what happened.

A useful decision after mentor review might be to remove an extra reporting feature and improve the request status instead. Explain the choice in your handoff notes. This shows that you prioritized the problem over the number of screens.

Use the remaining build time to complete the main workflow, address the selected usability issue and include an unsuccessful or unresolved example. Do not introduce a complex new service if it puts the existing working demo at risk. Run the successful path again after changes, since revisions to one stage can affect what the next role sees.

### 16:45 — Demonstrate and hand off what actually works

The final demo and handoff block begins at 16:45. Introduce the fictional or synthetic data and name the person your project helps. Start from the same entry point a reviewer will find in the running application. Complete the task, show the state change and explain what a different user or role sees where relevant.

For the equipment example, a strong walkthrough can show the request being created, a sample handler acknowledging or approving it and the student discovering the resulting status. For the club example, show an unassigned volunteer becoming assigned to a task and seeing that assignment. If a feature is unfinished, demonstrate the part that works and describe the earlier or later stages you have not implemented.

Before the demos, test the setup from a clean checkout. Use the [GitHub guide to writing a README](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) to organize the project summary, configuration, sample records and expected outcome. An application that works only on the original developer's laptop is more difficult for a reviewer to assess.

Upload the repository and known limitations by 18:00. Include a short summary of the intended user and a walkthrough of the working campus task. A local build is acceptable; deployment is not required by the supplied brief.

### Recognize what the sprint rewards and decide whether to enter

The rubric rewards usefulness at 35 percent, working implementation at 35 percent, usability at 20 percent and handoff at 10 percent. Your strongest evidence should therefore identify a real type of problem and demonstrate a functioning way to address it with the provided sample data. Clear navigation and a reproducible setup improve the quality of that evidence.

The event provides showcase recognition for Best campus workflow and recognition for Best handoff. These awards have no stated monetary amount. The certificate setting is Submitted project, so submitting a project is the relevant configured basis for certificate recognition. Participation or a certificate does not guarantee academic attendance or credit.

Before registering, check Rally's displayed date and registration deadline. Decide whether to work independently or form a team of up to three. Bring at least one prepared development laptop per team and a small synthetic dataset. If you have not yet chosen a problem, observe a campus request or volunteer handoff and identify where someone loses information.

Arrive with a simple question that can guide your work: what will the user be able to do, and how will they know it has happened? If you can demonstrate that answer in one functioning workflow and another person can run your project, you will have built something valuable to review and improve.
