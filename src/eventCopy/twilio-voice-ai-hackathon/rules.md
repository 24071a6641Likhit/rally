### Establish eligibility and distinguish the two schedules

Before entering, read the [official competition rules](https://twilio.devpost.com/rules). The supplied competition material makes eligibility dependent on age and location requirements. Being able to open Rally or create a Twilio account is not, by itself, evidence that you qualify for the reference competition or its prizes. Teams and organizations should designate a representative in accordance with those rules. Refer questions about the competition's eligibility and submission process to Devpost Support.

Rally's sample listing allows individual entries and teams of up to four, with a capacity of 100 participants. Registration is not a substitute for an entry on the external competition platform. Use the dates and registration deadline displayed in Rally when considering this sample listing, and consult the relevant external rules for any actual competition entry.

The original Devpost brief supplied with the listing specifies the following reference dates in Pacific Time:

- Registration and submission: December 1, 2026 at 9:00 AM PT to January 25, 2027 at 5:00 PM PT.
- Promo-code request cutoff: January 22, 2027 at noon PT.
- Judging: February 4, 2027 at 9:00 AM PT through February 16, 2027 at 5:00 PM PT.
- Winner announcement: February 19, 2027 at 2:00 PM PT.

Do not treat those dates as Rally's own registration schedule or interpret this listing as a new Twilio promotion. The sample Rally activity window of 10:00 to 17:00 IST belongs to its asynchronous configuration. There is no requirement in that sample window to remain on one continuous call. Plan around confirmed deadlines, allow time for account setup and submission checks, and do not convert a deadline by assuming that noon in Pacific Time means noon in India.

No certificate is configured for this listing. Participation does not establish entitlement to academic attendance, academic credit or a prize.

### Register your track, team and planned interaction

You must choose one of the two tracks for an entry: The Voice AI Agent or The Voice-First NPC. A project may contain both useful and fictional elements, but its entry needs a coherent track choice. If you are unsure which description applies, identify the main purpose of the call and consult the official rules or Devpost Support rather than assuming a hybrid entry can compete twice.

Rally's registration questions ask you to select a track, indicate the intended voice integration and explain who will call your agent and what should happen. You can choose Still deciding for the integration. A model or orchestration framework is optional at registration; whatever you ultimately use should be explained in the submission.

A useful registration description for a practical project might be: a fictional equipment borrower calls to reserve a practice item, confirms the chosen slot and hears the result returned by a test booking service. That identifies both the intended audience and the successful outcome. A description for a character project could name a fictional archivist, explain that the caller investigates a record discrepancy and state that the story concludes when the caller discovers the explanation.

For a team, settle who will communicate about entry requirements and who can maintain each component during judging. The requirement to designate a representative should not be confused with a particular division of development work. You are free to allocate integration, modeling, testing and presentation tasks in a way that suits your group.

If your team changes after you have supplied details, use the relevant registration or submission support channel to check what changes are permitted. The available brief does not specify a separate Rally procedure for late membership changes, so do not assume that adding a person's name to a repository automatically changes the official roster.

### Build with an eligible integration and account

Your entry must include a working voice agent connected to a live call using an eligible Twilio integration. The supplied choices are Conversation Relay, Agent Connect, Media Streams and Elastic SIP Trunking. You may bring an AI model of your choice. Review the [starter kits](https://twilio.devpost.com/resources) and the documentation for the integration you intend to use.

A recorded narration that sounds like a telephone conversation is not sufficient evidence of a working call. Likewise, a model responding in a terminal or browser does not demonstrate the required live voice connection by itself. Establish the telephone path and verify the interaction through that path before relying on it in your submission.

For account setup, the reference resource page describes a limited USD 25 credit offer, with one request per eligible entrant and processing of up to three business days. These are the terms from the supplied brief, not guaranteed available credit through Rally. Check the official conditions and your account status before depending on a credit code. If you cannot use a code or trial feature, review the [trial documentation](https://www.twilio.com/docs/usage/trials) and available account options. Do not assume paid services are covered.

Keep access tokens and other credentials outside the public project materials. Configure the service so another authorized teammate can understand how it runs without sharing secrets in a public issue, a video or a chat screenshot. In your documentation, list configuration variable names and their purpose, but leave their values private.

### Establish originality and responsible test boundaries

Submit original work or explain the significant updates made to an existing project during the submission window. The official rules govern acceptable prior work and third-party rights. You do not need to claim that you wrote every library or created the underlying AI model. You do need to be accurate about which components your team implemented and what you changed.

If you start from an open-source starter kit, acknowledge it and preserve the relevant license obligations. Explain how the kit was extended into your voice experience. If your project already existed as a text chatbot, describe the new voice integration, conversational changes and recovery behavior rather than presenting the entire earlier project as work completed for this competition.

Use synthetic records when demonstrating booking, support or dispatch actions. Designate the external system used in the demo as a test environment and identify it in your write-up. A reservation in a fictional inventory can be examined and reset without preventing a real person from borrowing equipment. A support ticket creation can return a convincing reference without sending a request to an actual maintenance service.

Treat fictional characters and factual claims separately. An invented character can describe the Lantern Archive and its imaginary records, but the description should not be represented as evidence of real people or organizations. Be clear about the boundaries of what your project does. If you use external sound, voice assets, libraries or data, check that you have the necessary rights under the official rules.

Read the [Twilio privacy policy](https://www.twilio.com/en-us/legal/privacy) and consider what your application captures, stores and sends to other services. If calls are recorded for a demo, ensure you have the appropriate permission from participants and any other permissions required by the applicable terms. Keep personal phone numbers, private conversations and unnecessary identifying details out of public clips and repository files.

### Confirm actions before calling them complete

The voice experience should distinguish a conversational response from a completed external action. This is a practical interpretation of the requirement to show a working agent, not an extra scoring hurdle or a new competition policy.

In a booking flow, collect the details that the test service actually needs. Read back important values before creating the reservation. If the service reports an unavailable slot, the agent should not tell the caller it succeeded. Display or describe the true result, and make sure your demo shows how the agent returns to a useful point in the conversation.

If the caller changes a date before confirming, invalidate any tentative choices that were based on the previous date. If the request was already submitted before its outcome became uncertain, use a suitable verification step rather than immediately creating another test booking. Make clear in your testing notes which behavior was implemented.

For a fictional persona, completion may mean discovering the central clue, reaching an intended ending or choosing to leave the interaction. The same principle applies: a story state should only claim that a clue was found when the caller actually encountered it. Decide what counts as a completed experience in your project and show the decision in the demo.

The brief expects natural voice interaction, including handling interruptions and changes of direction. Test the chosen behavior by speaking over a response, asking for clarification and pausing before answering. There is no fixed response-time threshold specified in the supplied material; explain any measured delay honestly and distinguish a successful response from a failed or abandoned call.

### Prepare the written entry, repository and recorded demonstration

Your submission must describe the intended caller, the chosen track, what the conversation accomplishes and the role of Twilio in the architecture. Name the eligible voice integration, the AI backend and any relevant external tools. Explain a successful interaction and a point where the agent recovers or confirms a detail.

The repository must be public on GitHub, GitLab or Bitbucket, have a visible open-source license and contain runnable setup instructions. Include dependencies and prerequisites, and identify required account configuration. Document how to start the backend and test the chosen voice connection without supplying private key values.

The video must be a public YouTube demonstration under three minutes. Show the agent working through a live call. The brief recommends putting a working interaction in the first ten to fifteen seconds so a reviewer can quickly understand what you built. This recommendation concerns presentation; it does not replace the required live call or change the under-three-minute limit.

If your video shows a booking, include evidence of the resulting synthetic record. If your character reveals a clue, allow the reviewer to hear the caller's question and the character's relevant response. Do not depict a mock interface or narration as though it were a completed live transaction. A concise explanation of the implementation can follow the working interaction.

An architecture diagram is optional. If used, it should clarify how the telephone connection, the application, the model and external tools interact. A judge should be able to understand the same architecture from the written entry and repository even if no diagram is included.

### Provide usable judge access without exposing credentials

A judge must be able to try your agent through a working phone number or a hosted outbound-call trigger. Supply the dialling format or the trigger instructions and identify the supported test interaction. Include any sample account or other restricted test access through the designated submission mechanism rather than the public video or repository.

If the entry uses an outbound trigger, clearly describe whose number may be entered and how it is used. Tell the judge what normally happens after activating the trigger, including the expected wait if you have measured it. Do not build your test around contacting unrelated real people. Use authorized numbers and appropriate test arrangements.

Check that the number can actually be dialled from the intended test conditions. A successful call made from the account owner's device does not necessarily prove that another person can call. Ask an authorized tester to follow the instructions from the start, without relying on your explanations. Record any known restrictions that could affect a reviewer's ability to test it.

Keep the application and its dependencies available for the supported hours you describe. The supplied brief does not establish an independent uptime guarantee or a fixed hosting platform. State any known limitations rather than offering availability you cannot maintain. Verify the access instructions again before submission.

### Understand the screening, rubric and awards

The reference rules describe an initial eligibility and viability screen, followed by five equally weighted judging criteria. Each criterion contributes 20 percent. Consult the [official rules](https://twilio.devpost.com/rules) for the authoritative competition details; the following descriptions explain how the supplied rubric relates to your evidence.

- **Technological Implementation (20 percent):** The working Twilio voice integration, AI backend, latency and interruption handling. Provide evidence that the call travels through your actual system and that relevant recovery behavior works.
- **Design (20 percent):** The quality of the conversational experience, including turn-taking, appropriateness of the voice and response to unexpected input. A short answer that enables the next turn may demonstrate better design than a long, technically impressive explanation.
- **Potential Impact (20 percent):** The usefulness or value of the experience for the intended caller. Explain a particular context in which using the telephone makes sense instead of merely claiming that everyone would benefit.
- **Innovation / Idea (20 percent):** The originality of the concept and what the voice interface makes possible. Identify what distinguishes the interaction from a generic chatbot connected to a phone.
- **Presentation (20 percent):** The clarity of the live call, project explanation and submission evidence. Check that the recorded result supports the claims in your written entry.

The original prize schedule lists one first-place winner receiving USD 7,500 and one second-place winner receiving USD 3,000 in each track. Six honourable mentions of USD 1,500 each are open to either track. This gives a total of USD 30,000: USD 21,000 across the two track award pairs and USD 9,000 across the honourable mentions. These are reference awards, subject to the original rules, and not newly offered Rally prizes. Consult the official competition terms for any questions about eligibility, distribution or tax treatment.

### Handle common complications before submitting

**Case 1 — A trial account works for your own device but not for the tester.** Your call reached the agent when you tested it, but another team member cannot reach the same service. The entry requires usable judge access, so first check the account's supported features and dialling conditions. Review the integration documentation and test with an authorized second device. If a restriction persists, resolve it through the supported account options and describe the actual limits. Do not claim that a recording substitutes for callable access.

**Case 2 — Your project combines a service with a fictional character.** The agent acts like an invented librarian but also makes test reservations. The binding requirement is to choose one track. Identify whether the central demonstration is a completed service transaction or a fictional interactive experience. If the distinction remains uncertain, seek clarification from Devpost Support. Do not assume that choosing both tracks doubles the opportunity for recognition.

**Case 3 — The caller changes a detail after the backend has been contacted.** Your service may have already received a booking request when the caller says they meant Friday instead of Thursday. Keep effects confined to test records and distinguish the original action from the proposed correction. Check whether a reservation exists before attempting another operation. If the available backend does not support modification, explain that limitation and show a safe recovery rather than implying the original reservation vanished.

**Case 4 — You used code written before the competition.** The requirement allows a significantly updated existing project when the changes are explained. Identify the previous features, locate the new voice connection or conversational work and document the differences. Preserve third-party acknowledgments. If you are unsure whether your changes meet the official standard, ask the competition's support channel before describing the entry as eligible.

**Case 5 — The published video works only while signed in.** The demo must be public. Open its link in a browser session that has never signed into your account and confirm that the intended video plays. Make the correct version accessible and repeat the check. Also inspect the actual duration: an export that lasts exactly three minutes does not satisfy an under-three-minute requirement.

**Case 6 — Your judge instructions contain a secret.** Private test details should use the designated access fields, and production credentials must not be exposed. Remove the secret from public materials, review any earlier public copies and take appropriate credential-protection steps if exposure occurred. Replace any required tester access with the authorized mechanism and verify that judges can still follow the resulting instructions.

**Case 7 — The credit code has not arrived.** The original offer described limited availability and processing of up to three business days. That is not a guaranteed immediate allocation. Check the status through the official resource process, read the trial documentation and make a feasible account plan. Do not misrepresent your account status or presume that Rally has a separate credit pool.

**Case 8 — The phone call works, but the story or action is incomplete.** A successful greeting is useful progress, not proof of full functionality. The entry requires a working conversational experience. Narrow the supported task, finish the smallest complete journey and test it with someone who has not seen the script. Disclose limitations in the entry rather than editing the demo to imply unimplemented features.

### Perform your final compliance check

Before handing in the project, compare the registration and submission information with the official rules. Confirm the track, eligibility and team representative. Check that the original work or disclosed updates are easy to identify. Confirm the chosen integration is included in the brief and that an independent live call succeeds.

Review the submission in the same order a judge might encounter it. Open the written entry, follow the repository link and find the license and setup instructions. Open the public video and check its runtime. Then use the phone number or outbound trigger exactly as documented. Confirm that the supported conversation can finish and that any external action stays within the identified test environment.

Finally, verify that the public materials do not contain private phone numbers, test secrets or customer data. Submit through the applicable competition mechanism and retain the versions of the materials you actually submitted. For uncertainties about official eligibility, prize terms, deadlines or entry procedure, contact Devpost Support and consult the [competition rules](https://twilio.devpost.com/rules) rather than relying on assumptions drawn from the sample Rally listing.
