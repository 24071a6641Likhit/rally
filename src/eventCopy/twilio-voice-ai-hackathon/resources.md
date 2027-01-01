### Start with the resources that match your current problem

You do not need to read every technical reference before you make a telephone call. Begin by identifying whether your immediate problem concerns eligibility, account access, the voice connection or conversational behavior. Use the following references as entry points. Links are supplied with the event brief; check the destination for the applicable current conditions.

- [Read the official Devpost rules](https://twilio.devpost.com/rules) when deciding whether you qualify, checking what counts as acceptable work or preparing the entry for submission. Keep this reference separate from the sample Rally dates.
- [Explore starter kits and office hours](https://twilio.devpost.com/resources) when selecting Conversation Relay, Agent Connect, Media Streams or Elastic SIP Trunking. Look for a starter that fits your model and the integration you can support. The supplied brief identifies OpenAI, Anthropic and Gemini starter options.
- [Create a Twilio trial account](https://www.twilio.com/try-twilio) if you do not already have an account. Complete only the account setup appropriate to your own situation.
- [Review trial account documentation](https://www.twilio.com/docs/usage/trials) before assuming an account can support a given phone number, feature or testing condition. Use it to understand what needs to be checked or configured.
- [Open the Twilio developer documentation](https://www.twilio.com/docs) when diagnosing the selected voice path, relevant account settings or integration behavior. Select the reference for the actual component rather than applying instructions from an unrelated voice product.
- [Join the Twilio developer Discord](https://discord.gg/bss29kMnG2) to ask technical questions or look for collaborators. Provide a minimal description of your issue and remove credentials, identifying data and unnecessary phone numbers before sharing any logs.
- [Read the Twilio privacy policy](https://www.twilio.com/en-us/legal/privacy) while reviewing how your application handles telephone calls and related information. It does not replace the need to consider permissions and obligations concerning any additional services you use.

Devpost Support is the supplied competition contact. Use that channel for questions about eligibility, entry requirements and competition-specific terms. The developer community is more appropriate for asking which technical reference to follow when you cannot establish a working call.

### Prepare the account, application and testing environment

Before programming your call logic, establish what must be available for a test. You need access to your chosen Twilio integration, a model or backend, an environment where the required application components can run, and an authorized way to make or receive test calls. Choose a development environment that suits the starter kit; there is no requirement in the supplied brief to use a particular editor or operating system.

The original Devpost resource brief describes a limited USD 25 credit offer, one request per eligible entrant, with processing of up to three business days. These are reference terms, not a new Rally offer. The supplied cutoff was January 22 at noon PT. If you are consulting the original offer, open the form through the [official resource page](https://twilio.devpost.com/resources) and check its conditions.

The supplied credit redemption path in the Twilio Console is Billing, followed by Add more funds and Redeem promo code. Confirm that the account and code are the ones intended for the project. Consult the [trial documentation](https://www.twilio.com/docs/usage/trials) and review your account configuration and usage before enabling features that could incur costs.

Make a preparation checklist:

- Select one track and write a single-sentence caller goal.
- Choose a candidate eligible Twilio integration and identify an appropriate starter example.
- Confirm the model backend can receive and respond to a simple input.
- Decide how teammates will configure their development environments securely.
- Identify an authorized number or call trigger for tests.
- Prepare a small fictional dataset or an original set of character facts.
- Establish which results you will observe to judge whether the system works.
- Reserve time for independent testing, recording and submission.

If you already have an account or an existing application, review what it can actually do rather than blindly repeating setup steps. A functioning model and a tested local service may let you concentrate on voice integration. However, retain a record of existing work so your submission can accurately identify what you developed during the relevant competition window.

### Beginner route: establish one complete telephone exchange

If voice integration is new to you, start with the simplest possible conversation. A well-chosen first test has few dependencies and a clear expected outcome.

1. Open the [starter kits](https://twilio.devpost.com/resources) and pick a supported integration and model combination. Follow the relevant setup instructions for that combination.
2. Run the smallest example with its required configuration. Keep secret values in an appropriate private configuration mechanism, not inside your public source files.
3. Establish a test number or authorized outbound call path. Connect it to the application according to the selected integration's instructions.
4. Make a call. Have the agent ask a short question, such as which fictional day you would prefer for a booking.
5. Respond with one clear answer. Check that the spoken answer relates to what you actually said rather than simply replaying a fixed greeting.
6. Make a second call and give a different answer. Compare the resulting response and the application observations.
7. Add a second turn that depends on the first. Ask the agent to remember the selected day and confirm it before ending.
8. Introduce one correction. Change the day during the call and observe whether the system confirms the new choice.

Only after those steps work should you introduce a reservation service or an elaborate fictional character. If the agent fails at step five, a larger dataset will not fix the telephone exchange. Work backward from the observed failure and check the relevant component.

You can practice conversational logic without completing the phone integration by testing your backend with text inputs or local examples. That is a useful development technique, especially when telephone setup is taking time. It is not a replacement for the final live call required by the event. Keep a separate milestone for verifying the complete voice path.

### Experienced route: isolate the important behaviors

An experienced builder may already have a model connected to external tools or a service capable of handling several simultaneous sessions. Begin by selecting a small scenario that demonstrates why telephone interaction matters. Resist the temptation to measure progress only by the number of integrations.

Establish a clear contract between the conversation and the action service. For a reservation, the validated input might include an equipment identifier, date and slot. The response should indicate a confirmed reservation, an unavailable request or an uncertain outcome. Capture the identifier returned by the service rather than asking the model to generate a convincing-looking reference.

For a fictional character, make the contract about story state. The conversational model can phrase responses naturally, but your application should have a reliable way to distinguish known facts, already revealed clues and completed story events. Test whether the state remains coherent across questions asked in different orders.

Choose a latency observation method appropriate to your implementation. For instance, record the interval between the end of an identifiable caller utterance and the beginning of the next agent response during a test. Note how you measured the interval, rather than implying that your observation represents every caller or every network condition.

Exercise interruption behavior while the agent is delivering a longer sentence. Check whether the implementation responds to the new caller input, ceases obsolete output where supported and updates the conversation state. If the interruption occurs near an external action, examine whether the action was attempted and what result followed. The objective is both a usable voice exchange and consistent backend behavior.

### Worked example: test an equipment reservation hotline

Use the following illustrative records to develop an independent test environment. The data describes no actual campus equipment service.

Your fictional practice inventory contains one tripod. Friday at 14:00 and Friday at 16:00 are initially available. Thursday at 14:00 is also available. A new reservation may be created only after your agent has received an explicit confirmation. Think of this as your example application's design decision, not an official timing or booking requirement.

Start with this successful path:

1. Caller: “I'd like to borrow the tripod on Thursday.”
2. Agent: “I can check Thursday. Would you prefer the two o'clock slot?”
3. Caller: “Actually, Friday.”
4. Agent: “Friday instead. The two o'clock and four o'clock slots are available. Which would you like?”
5. Caller: “Four.”
6. Agent: “One tripod on Friday at four o'clock. Shall I reserve it?”
7. Caller: “Yes.”
8. The test booking service creates a record and returns the fictional reference T-104.
9. Agent: “Your Friday four o'clock reservation is confirmed. Your reference is T-104.”

The expected final record contains one tripod, Friday, 16:00, confirmed status and reference T-104. There should be no new Thursday record. Check both the spoken outcome and the backend. The example reference should be generated or returned by your test service in this scenario, not copied into every response irrespective of the outcome.

Now reset the records and introduce an unavailable-slot test. After the agent presents Friday options, simulate another fictional reservation taking the 16:00 slot. The caller selects four o'clock and confirms. The test service returns an explicit unavailable result. The agent should explain that this reservation was not created, recheck the remaining slots and allow the caller to choose a different one.

If the caller accepts 14:00 instead, ask for confirmation of the revised details and perform a new test operation. Verify that the final record refers to 14:00, not 16:00, and that the unsuccessful attempt produced no additional reservation. This exercise demonstrates both handling a correction and responding to a changing external state.

Finally, simulate a lost response after a test service receives a request. Do not assume a lost response means the action failed. Look up the request using a suitable test record identifier or other supported reconciliation method. The caller can hear that confirmation is pending until the result is known. Compare the number of stored reservations before and after the recovery. A duplicated booking exposes a problem that a cheerful spoken confirmation would otherwise conceal.

### Worked example: create a character with a consistent mystery

For a Voice-First NPC, make a tiny original fictional world called the Lantern Archive. Your character is an archivist comparing an older photograph with a later inventory. The picture shows a lamp, while the inventory omits it. The explanation is that the room was rearranged between those records and the lamp appears in a separate maintenance note.

Write down three facts your character can reveal:

- The photograph is dated before the room was rearranged.
- The inventory was prepared after that rearrangement.
- A maintenance note mentions the lamp separately.

The caller begins without any of the three facts. If the caller asks about the picture, the archivist reveals the first fact. If they ask about the inventory, the archivist reveals the second. A question about other records can reveal the third. The precise wording may vary, but the facts should not contradict each other.

Consider two complete journeys. In the first, a curious caller interrupts the introduction and asks about the photograph. The character answers directly. The caller asks why the inventory disagrees, prompting the archivist to explain the two dates. The caller proposes that the lamp was moved before the inventory was written. The archivist refers to the maintenance note, then acknowledges that the records describe different moments and closes the case.

In the second journey, the caller begins by asking whether the lamp was stolen. Instead of accepting the unsupported premise, the archivist asks what the caller has learned from the records. The caller chooses the maintenance note first and later asks about the photograph and inventory. Once the caller identifies the different dates, the archivist can deliver the same resolution by a different conversational route.

Test an unrelated question as well. The caller asks the character for a real restaurant address. The character can explain that it only has knowledge of the fictional archive and offer to discuss another clue. Test repeated silence and a request to stop. A fictional experience is more usable when a caller can end it without being forced to finish the mystery.

Record the two journeys with an authorized tester. Compare the revealed facts, the order of discovery, the resulting story state and whether the caller understands the conclusion. This lets you evaluate an original interaction without attempting to score every possible sentence produced by a model.

### Maintain a call worksheet with concrete observations

Use a consistent worksheet for each test so your teammates can distinguish an observed problem from a suspected explanation. Copy the following fields into your development notes:

- Test identifier and project version.
- Track, intended caller and scenario.
- Integration and relevant backend configuration.
- Starting test records or story state.
- Caller action and expected response.
- Observed spoken response and backend result.
- Timing observation, if measured, and measurement method.
- Pass, fail or inconclusive result.
- Next change and the condition for a successful retest.

Here is a filled fictional example. It demonstrates how to write test evidence, not actual measurements from a completed hackathon project.

- Test identifier: booking-correction-03; isolated development version.
- Scenario: a borrower changes Thursday to Friday while hearing the original options.
- Integration: chosen test voice path connected to a mock booking service.
- Starting state: both Thursday and Friday practice slots available; no reservation for this caller.
- Caller action: request Thursday, interrupt with Friday, choose 16:00 and confirm.
- Expected: agent acknowledges Friday, reads back Friday at 16:00 and creates only that reservation.
- Illustrative observation: agent acknowledges Friday but repeats a Thursday slot in the final confirmation. No reservation has been submitted.
- Timing: not measured in this example.
- Result: fail, because the tentative selection still refers to Thursday.
- Next change: clear the tentative slot when its date changes.
- Retest condition: after the same correction and confirmation, the mock service contains exactly one Friday reservation and no Thursday reservation.

Keep additional worksheets for a normal request, an ambiguous answer, silence, an unsupported question, a temporary service failure and an independent call from a second authorized device. For a character project, replace the reservation check with the relevant clue and ending state. Re-run the worksheets affected by a change, not just the test that first exposed the issue.

### Diagnose problems from symptoms rather than guesses

**The call does not connect.** The observable symptom is that the number or trigger never reaches the agent. Possible explanations include an unsupported account feature, an incorrect dialling format or an unavailable application endpoint. Review the specific integration documentation and account conditions. Check a minimal call connection before involving the model. Confirm improvement by repeating the call from an authorized device using the same access instructions you intend to share.

**The caller hears a greeting but receives no answer.** The phone connection may be working while the next step in the conversational backend is failing. Inspect whether the application obtained the caller input and whether the intended model processed it. Try a simple question with no external tool. Verify that the reply changes appropriately when you ask a different question.

**The agent talks over a correction.** Listen for whether the output continues after the caller says a different date or asks a new question. The selected integration or application may not have handled the new input as intended. Compare the observed sequence with its interruption-handling documentation and inspect when the application updates the conversation. Retest with an intentional overlapping utterance and check the final state.

**A reservation is confirmed but no test record exists.** The model may have generated a response before receiving a successful action result. Examine the external service's actual response and connect successful confirmation to verified state. Re-run both an accepted request and an explicit rejection. Check that the spoken reference matches the stored record only in the successful case.

**A caller hears the same question repeatedly during silence.** The application may be handling a missing input as if it were a new turn to repeat indefinitely. Review the chosen session and silence behavior. Try a short pause, a longer pause and an explicit request to end. Verify that the prompts give the caller a usable opportunity to answer and that the session exits predictably according to your design.

**The fictional character contradicts an earlier clue.** The project may be relying on generated text without consistently preserving the defined story facts. Compare the answer with your original fact list and the state of discovered clues. Make the relevant facts available to the conversational logic and test two different orders of discovery. Confirm that both journeys can reach the same coherent explanation.

**The judge cannot access the submitted demo.** A signed-in browser may conceal a repository or video permission problem, while a phone test made from your own account may conceal an account-specific restriction. Open public links while signed out and have another authorized person follow the dialling or trigger instructions. Verify the actual submission version, not a nearby development copy.

When a technical question remains unresolved, use the [Twilio documentation](https://www.twilio.com/docs) for the chosen integration and the [developer community](https://discord.gg/bss29kMnG2) for a focused question. Describe your integration, expected result, observed behavior and smallest reproducible test without including credentials or private telephone information.

### Prepare a demonstration and a handoff another person can use

Plan a video that is safely shorter than three minutes. A possible structure is a working call in the opening fifteen seconds, a further fifty seconds showing an important correction and the outcome, thirty seconds explaining the intended user, thirty seconds showing the system components and thirty seconds demonstrating a second relevant behavior. A ten-second closing summary would bring this illustrative plan to 165 seconds. Check the exported duration rather than relying on the plan.

Use an authorized test caller and avoid revealing personal numbers or secrets when showing a phone screen or console. If the agent performs a transaction, show the synthetic record corresponding to the call. If the project is a character, the recording should let a viewer follow the actual question and response, not just hear a narrator describing the character's personality.

Write the repository's setup guide for someone who has not seen your development laptop. List prerequisites, dependencies, required private configuration, startup steps, the role of the selected Twilio integration and an example test interaction. Identify which components must remain reachable for judge access. Place the visible open-source license where a reader can locate it.

For the judge handoff, prepare the supported dialling format or outbound trigger, a short scenario, known limits and any designated restricted testing instructions. If the trigger uses a telephone number, explain whose number is appropriate to enter, what will happen and how long the observed call connection normally takes. Do not expose production credentials or rely on a real customer's records for the demonstration.

### Final reference for your build-and-submit round

Return to this checklist whenever a new feature changes your working call:

- One chosen competition track and a clear caller goal.
- One of the four supplied eligible Twilio voice integrations.
- A functioning model or conversational backend.
- Independent live call successfully completed.
- Corrections, interruptions, silence and relevant failures tested.
- External actions confirmed through synthetic records, or fictional facts verified against the character's state.
- Public repository, visible open-source license and runnable setup instructions.
- Written explanation of the caller experience, architecture and new work.
- Public YouTube demonstration under three minutes, with the live interaction near the beginning.
- Working judge number or hosted outbound trigger, with appropriate private test details handled separately.
- All five judging criteria addressed through concrete evidence rather than unsupported claims.
- Registration and submission dates checked against the relevant platform and original competition rules.
- Account usage reviewed and public materials checked for private information.

If you can repeat the intended call, explain why it succeeds and let another person reproduce it, you have a useful submission foundation. Keep the test worksheet and the links to the [official rules](https://twilio.devpost.com/rules) and [starter resources](https://twilio.devpost.com/resources) available throughout the build. Use them to resolve questions as they arise rather than adding assumptions to your published entry.
