### What happens when the phone rings?

A caller asks for an equipment reservation, starts to say Thursday, then corrects the date to Friday while the voice on the other end is still speaking. Instead of finishing its original sentence or creating the wrong reservation, the agent stops, acknowledges the correction and checks Friday. The caller hears a confirmation only after the test reservation has actually been created. That small exchange is the experience you will build: a real-time AI agent that can listen, respond and adapt during an ordinary telephone call.

The Twilio Voice AI Hackathon is an asynchronous build-and-submit event hosted through Devpost and demonstrated through live phone calls. You can work individually or in a team of up to four, subject to the age and location requirements in the [official competition rules](https://twilio.devpost.com/rules). Choose a model and connect it to a call through an eligible Twilio voice integration. By the time you submit, your project should be a working conversational experience with a publicly accessible code repository, a concise demonstration video and a number or outbound-call trigger that a judge can actually use.

Think of the telephone as the interface rather than an accessory to an existing chatbot. A caller cannot scan a screen, read a long list at their own pace or scroll back to an earlier answer. Your project needs to make each spoken exchange understandable as it happens. The caller should know what information the agent needs, whether it understood the previous answer and what the next step is.

The Rally listing is a sample event configuration based on the supplied Devpost brief. Its capacity is 100 participants, with a sample activity window of 10:00 to 17:00 IST. Because the event mode is asynchronous, that window is a planning reference rather than a live classroom timetable. Check the displayed Rally dates and registration deadline when deciding whether to join. The original competition dates and promotional terms are separate reference information, not new offers created by Rally.

### Choose the kind of conversation you want to create

The first decision is whether the voice should help someone perform a useful task or let someone interact with a fictional character. The two tracks give you very different ways to demonstrate what voice makes possible.

**Track 1 — The Voice AI Agent.** Create an agent that accomplishes a useful goal over a telephone call. A booking line might collect a date and time, check whether a slot exists and create a reservation. A support line might clarify a problem, classify the request and create a test service ticket. A dispatcher could gather the details needed to allocate a simulated request.

For this track, start by writing the last sentence you would like a successful caller to hear. If it is something like “Your request has been recorded under reference 104,” decide what system generates that reference and how the agent verifies the result. A convincing sentence alone is not a successful action. The result needs a corresponding record or observable change in a test system.

**Track 2 — The Voice-First NPC.** Create a fictional non-player character that is interesting to speak with. A mystery hotline might introduce the caller to a strange archive and invite them to investigate an unusual sound. Their questions determine which clue the character reveals first. The character can have a distinct personality without forcing every caller through the same sequence of dialogue.

Here, a successful result is an interaction that feels responsive and coherent. You might define what a character knows, which clues have been uncovered and what makes the conversation reach a conclusion. Unlike the first track, the goal does not have to be a practical transaction. A caller may simply enjoy discovering a fictional situation through a natural conversation.

Choose based on the kind of outcome you can demonstrate. A useful hotline with a small but dependable service often gives you clearer evidence than an ambitious assistant that claims to solve everything. Similarly, a character with three convincing conversational branches can be more memorable than an elaborate fictional universe that a caller cannot explore before losing interest.

### Develop a useful hotline from the caller's point of view

Consider an illustrative equipment-lending hotline for a fictional student media club. Its user is someone who wants to borrow a tripod and does not have time to search through several forms. All equipment records, availability and reservations in the example are synthetic, so the demo never changes a real club's inventory.

At the start of the call, the agent introduces itself in a single sentence and asks what the caller needs. The caller says they need a tripod on Thursday afternoon. The agent identifies the equipment and day, but afternoon is not a precise time slot. Rather than presenting every reservation in a long monologue, it asks whether the caller means the earlier or later of two available practice slots.

The caller begins to choose the earlier slot, then says, “Actually, Friday.” The system updates the date, clears any tentative Thursday slot and checks Friday instead. This is an important detail: keeping an old time as if it still applied could produce a reservation the caller never intended. The agent repeats the equipment, Friday and the selected time in a short confirmation.

After the caller agrees, the backend attempts to create the reservation. If the service returns a reference, the agent can read that reference aloud and explain the outcome. If the service rejects the booking because another fictional borrower has taken the slot, the agent says that no reservation was created and offers a newly checked alternative. It never improvises a reference to fill the silence.

You can build this interaction around a tiny inventory. A few items, a limited set of time slots and an explicit rule for confirmation are sufficient. Make the test data easy to reset so that a new caller sees an available slot instead of inheriting a completed reservation from an earlier demo. The benefit of this small scope is that you can focus on conversation quality rather than the complexity of running an equipment business.

When you test the hotline, compare the spoken result with the stored record. If the call confirms Friday at the earlier time, the test system should show the same equipment and date. Then place a second call and deliberately make the original correction. If the record changes only after the new confirmation, you have evidence that the agent handles more than its rehearsed happy path.

### Give an original character a world with room for improvisation

Now imagine a different project called the Lantern Archive. In this fictional experience, the caller reaches an archivist who is investigating why a lamp appears in photographs of a room where no lamp was listed in the inventory. The caller can ask about the photographs, the inventory or the person who last used the room. None of these topics requires the caller to follow a numbered menu.

Your opening might be only two sentences: the archivist explains the discrepancy and asks what the visitor wants to investigate. One caller may immediately ask about the photographs. Another might ask whether the archivist has checked the room. A third may interrupt the introduction to ask who took the pictures. Each of those choices should be treated as a genuine conversational turn.

Prepare a small set of fictional facts. The photograph was made before the room was rearranged; the inventory was written afterward; and the lamp was listed separately in a maintenance note. The character can explain these facts in different orders, but they should not change from call to call. Decide which connecting inference the caller needs to make. In this example, the photograph and inventory describe different moments, so their apparent contradiction is not proof of a mysterious disappearance.

To make the interaction interesting, let the archivist react to a suggested explanation without immediately giving away the answer. If the caller guesses that a photographer invented the lamp, the character can ask which record supports that idea. When the caller connects the different dates, the archivist can acknowledge the discovery and offer a short conclusion. The story has an end, even though the route through it varies.

A caller who asks about an unrelated film or who requests a real-world address should not accidentally obtain invented facts presented as reality. The character can politely explain that their knowledge is limited to the fictional archive and offer another clue. If the caller wants to leave, the character can close the conversation naturally rather than attempting to keep the call going indefinitely.

Test the character with three people who have not read the script. Give them only the opening premise. Compare whether they hear the same underlying fictional facts, whether they discover different sequences of clues and whether each knows when the experience has ended. This gives you evidence of both creative design and consistent implementation.

### Select a voice integration and a model you can operate

The original brief identifies four eligible Twilio voice paths: Conversation Relay, Agent Connect, Media Streams and Elastic SIP Trunking. Explore the [starter kits and office-hour material](https://twilio.devpost.com/resources) to compare approaches and examples. Your choice should depend on what your project requires, what your account supports and which components your team can reliably operate.

Before choosing a model, sketch the exchange in terms of inputs and outputs. A caller speaks into a telephone. The voice integration connects the call to your application. Your application interprets the conversational input, determines what response or action is appropriate and returns a spoken result through the selected voice path. In a transactional application, another connection may also be needed to a test service that stores the outcome.

The exact components will differ between integrations. Some projects may rely on an integration that manages more of the speech exchange, while others may build more of that processing themselves. Read the documentation for the specific path instead of assuming that all four expose the same interfaces. If you already know a model or framework, that familiarity can reduce the time spent debugging unrelated infrastructure.

Use the first working telephone call as your milestone. An attractive web dashboard, elaborate database or polished character portrait cannot compensate for a number that nobody can reach. Connect the phone path, establish one exchange with your selected model and confirm that the caller can reply. Only then attach more elaborate actions or fictional story state.

Your initial test should answer three questions. Does the application receive the caller's input? Does the selected model or conversational logic process it? Does the caller receive the intended response? Write down where each operation occurs so that later, if an exchange fails, you can locate the failure instead of changing every component at once.

### Make interruptions, uncertainty and silence part of the design

Voice interactions are rarely as tidy as a prepared transcript. People start speaking while the agent is talking, correct themselves and sometimes stop halfway through a thought. An agent needs a useful way to recover from these ordinary events.

For the hotline, try interrupting a description of Thursday availability by saying that you want Friday instead. A successful design should stop or appropriately handle the overlapping speech, recognize the revised date and discard information that depended on Thursday. If the system cannot confidently determine what changed, a short clarification is better than silently guessing.

For the archive character, interrupt the opening with a question about the photographs. The character could answer that question directly and provide the remaining context only if needed. The caller should not be punished for being curious. Keep the character's underlying facts available without requiring every sentence in a rigid introduction to be played first.

Another important test is silence. A caller might need a moment to check a calendar or consider a clue. Choose a reasonable prompt and a stopping behavior for your own application. Avoid a rapid succession of repetitions that gives the person no time to answer. When the interaction cannot continue, explain what happened and allow the caller to end the session without pretending that a task was finished.

Backend failures deserve their own design. In the booking example, a service might accept the request but fail to return a response. That differs from a service that explicitly rejects it. Where the outcome is uncertain, the agent should avoid an unverified confirmation. A lookup or other suitable reconciliation step may establish whether the action took effect before a repeat attempt. Keep these experiments confined to test records.

### Build solo or divide the project into clear responsibilities

Working individually is a good option if you can keep the call journey small. You do not need to invent a complex application to exhibit a meaningful voice interaction. Decide on a single caller goal, use a familiar development environment and reserve time to verify the submission rather than spending the final hours adding features.

In a group of two to four, agree on responsibilities early. One person can focus on telephone integration, while another works on the conversational behavior. A third might develop the test service or fictional state and a fourth might run independent calls, challenge assumptions and prepare the demonstration. These are suggested responsibilities, not required team positions. In a smaller team, combine them according to your skills.

Give each component a simple handoff. The person building the conversational logic should know exactly what information the test service expects and what results it returns. The person testing the voice connection should know which backend must be running. A short shared description of these interfaces will avoid surprises when teammates combine their work.

If you are new to voice AI, begin with a starter project and concentrate on understanding the complete path of one call. An experienced developer can contribute by simplifying that path, identifying latency or reliability problems and helping the group compare results after each change. Neither role requires an advanced model if the chosen idea does not benefit from one.

### Turn the build into evidence a reviewer can understand

The event has a build-and-submit round. Your submission brings together the functioning call, the description of the project and the materials someone else needs to try it. Write these materials while you develop rather than attempting to reconstruct the system from memory afterward.

The demo video must be public on YouTube and shorter than three minutes. Use its first ten to fifteen seconds to establish a real working interaction. For example, show the caller changing the requested reservation date and the agent responding with an updated question. A later shot of the test system can demonstrate that the recorded outcome agrees with the call.

For the fictional character, you could open with a direct question about one clue. Show the character giving a relevant answer, followed by a second question that takes the story in another direction. A brief view of the story state can explain how the application remembers the discovered facts. Avoid using an edited sequence that makes separately simulated exchanges appear to be one live interaction.

Your public code repository needs a visible open-source license and runnable setup instructions. Include relevant dependencies, configuration requirements and an explanation of the chosen Twilio integration and model. A reviewer using the provided callable number or outbound trigger should not have to infer a missing dialling format or guess which interaction is supported.

An architecture diagram is optional. If you include one, use it to explain the route between the telephone, your application, the model and any external tool. A simple diagram that matches the working code is more helpful than a detailed diagram full of components that were never used.

### Understand what recognition rewards

The reference competition describes an initial eligibility and viability review followed by five equally weighted criteria: technological implementation, design, potential impact, innovation or idea, and presentation. Each contributes 20 percent. A polished recording alone cannot substitute for a useful working system, and an intricate technical implementation still needs an understandable caller experience.

For technological implementation, demonstrate the Twilio connection, model behavior, response handling and recovery. Design concerns how the conversation fits the caller, including turn-taking and voice choices. Potential impact asks whether someone would benefit from the resulting experience. Innovation concerns the originality of the idea and what the voice medium contributes. Presentation brings the evidence together so a reviewer can understand what is actually working.

The supplied Devpost reference lists a total prize pool of USD 30,000: USD 7,500 for first place and USD 3,000 for second place in each track, plus six honourable mentions of USD 1,500 each open to either track. These are original reference competition terms, not independent promises by Rally. Certificates are turned off in this sample configuration, and no academic credit or attendance is promised.

### Decide whether to register and plan your first build

Before registering, review the [official rules](https://twilio.devpost.com/rules) for eligibility, the competition terms and the acceptable use of prior work. Decide whether you would rather build a useful agent or an interactive character. Identify the person who will call, the first question the agent will ask and the outcome you intend to demonstrate.

On the Rally registration form, select your track and your intended Twilio voice integration. You can indicate that you are still deciding on an integration. Describe who calls your agent and what should happen in a successful conversation. The model or orchestration framework is an optional response. If you are organizing a team, confirm its membership and designate a representative where required by the official competition rules.

Set a personal first milestone: make a live call with one successful conversational exchange. Then expand it to include a correction, an interruption, a deliberate pause and a failed action or unavailable fictional clue where relevant. Once those work, ask a new person to place the call and use their observations to improve it.

Open the [Twilio starter resources](https://twilio.devpost.com/resources) before committing to a particular stack. Check the account requirements and any costs you would need to manage. When you can explain your idea in terms of a caller, a conversation and a verifiable outcome, you have a useful foundation for the hackathon.
