type Entry = [name: string, detail: string]

type Programme = {
  hours: [string, string]
  audience: string
  challenges: Entry[]
  agenda: Entry[]
  policies: Entry[]
  faq: Entry[]
  questions: [string, string, string]
  desk: string
  criteria?: [string, number, string][]
  recognition?: Entry[]
}

export const programmes: Record<string, Programme> = {
  'Campus Fix-It Sprint': {
    hours: ['10:00', '18:00'],
    audience:
      'Open to campus students working alone or in teams of up to three. Design, research and development roles are all welcome. Bring a narrow problem and a stack at least one person can run.',
    challenges: [
      [
        'Student services',
        'Choose a request students repeatedly have to explain, such as borrowing equipment. Show how a student can check requirements, submit a sample request and confirm that it reached the right place.',
      ],
      [
        'Club operations',
        'Find one point where a club loses information between a chat, form and spreadsheet. Prototype a handoff that gives the next volunteer both a clear action and a record they can find.',
      ],
      [
        'Wayfinding',
        'Help a newcomer find the right entrance to a room. Consider who maintains the route and how the interface handles a detail that changes, such as a closed door.',
      ],
    ],
    agenda: [
      [
        '10:00 · Problem framing',
        'Write one sentence naming the user, task and current difficulty. Ask another team to explain the task back to you before you commit to the build.',
      ],
      [
        '11:00 · First working path',
        'Create the shortest complete route from a starting state to a visible result. Prepare sample records and assign someone to check the workflow with a new user.',
      ],
      [
        '14:00 · Mentor review',
        'Show the current build and identify your biggest unresolved assumption. Use the next block to test it or solve the most important usability issue.',
      ],
      [
        '16:45 · Demo and handoff',
        'Give a live walkthrough and show how someone else can run the project. Upload the repository and known limitations by 18:00.',
      ],
    ],
    policies: [
      [
        'Data and consent',
        'Use synthetic records throughout the demo. Describe the real workflow without exposing student IDs, rosters, photos of private screens or institute credentials.',
      ],
      [
        'Credit and prior work',
        'List external libraries, templates and prior work in the README. Describe what your team changed during the sprint and who contributed to each part.',
      ],
      [
        'Reviewer access',
        'Use documented setup and a sample account. If a service requires payment or credentials, provide a local sample mode that lets reviewers complete the main task.',
      ],
    ],
    faq: [
      [
        'Can I come without a team?',
        'Yes. Pick a task that fits the time and use the mentor review to get a second opinion on what to cut.',
      ],
      [
        'Do we have to deploy?',
        'A local build is fine. Include clear setup steps and show the primary workflow from a fresh checkout.',
      ],
      [
        'What if a feature is unfinished?',
        'Demo the working journey and describe the missing part under limitations. The panel needs to be able to tell which behaviours are available.',
      ],
    ],
    questions: [
      'Which role are you most interested in?',
      'Development, Design, Research, Any role',
      'Describe one campus task you would like to make easier and who performs it today.',
    ],
    desk: 'Sprint check-in and mentor desk',
    criteria: [
      ['Usefulness', 35, 'Does the prototype address a clearly identified campus task?'],
      [
        'Working implementation',
        35,
        'Can a reviewer complete the main workflow with the supplied data?',
      ],
      ['Usability', 20, 'Does the interface make the next action and outcome clear?'],
      ['Handoff', 10, 'Can a second team run or extend the project using the README?'],
    ],
    recognition: [
      ['Best campus workflow', 'Showcase recognition for a useful working prototype.'],
      [
        'Best handoff',
        'Recognition for especially clear setup instructions and accessible sample data.',
      ],
    ],
  },
  'Night Sky Relay': {
    hours: ['18:00', '21:30'],
    audience:
      'Open to campus students in teams of up to four. Solo registrants can ask to join a field group at the briefing. Each station includes a beginner route and an optional harder clue.',
    challenges: [
      [
        'Find north',
        'Orient the chart with a compass and two known landmarks. Mark where north appears from your starting point and compare the chart with what your eyes can see.',
      ],
      [
        'Match the pattern',
        'Compare the spacing and relative brightness of the observed stars with two similar patterns. Write down which detail rules out the closest look-alike.',
      ],
      [
        'Explain the final answer',
        'Use the observation sheet as evidence. Include one clue that initially led your team to the wrong answer and describe how you checked it.',
      ],
    ],
    agenda: [
      [
        '18:00 · Equipment and route',
        'Collect a map, field sheet and pencil. Marshals explain the boundaries, red-light etiquette and the fallback for cloudy skies.',
      ],
      [
        '18:30 · Station rotation',
        'Start at your assigned station. Record an observation before asking for a stamp, then follow the marked route to the next stop.',
      ],
      [
        '20:15 · Final sky puzzle',
        'Return to the staffed table. Compare the four observations and write a short argument for your answer rather than listing guesses.',
      ],
      [
        '21:00 · Answer walkthrough',
        'Marshals reveal what each clue showed and compare two patterns that commonly get confused. Return borrowed charts and lights before leaving.',
      ],
    ],
    policies: [
      [
        'Shared telescopes',
        'Ask a marshal before moving or refocusing a telescope. Leave caps and filters at their station, and tell the next group if the view needs resetting.',
      ],
      [
        'Night visibility',
        'Keep lights dim around the eyepieces and aim them toward the path. Stay on the marked route and tell a marshal if a teammate needs to leave.',
      ],
      [
        'Weather and route changes',
        'If a station closes, use the marshal’s printed observation card and take the indicated path to the next staffed checkpoint.',
      ],
    ],
    faq: [
      [
        'Can we still play if it is cloudy?',
        'Yes. Printed observation cards use the same clues and scoring approach as the telescope stations.',
      ],
      [
        'Is there a shorter route?',
        'Ask for the table-based route at check-in. It uses station observations and can be completed in the staffed area.',
      ],
      [
        'What if our group cannot solve a clue?',
        'Record what you saw and ask the marshal for the first hint. Keep that detail on your sheet so it can inform the final puzzle.',
      ],
    ],
    questions: [
      'Which station would you like to try first?',
      'Chart reading, Telescope observation, Logic clues, No preference',
      'Tell the desk if you would prefer the table-based route or an equipment demonstration.',
    ],
    desk: 'Trail check-in desk and observatory marshals',
    recognition: [
      ['Best field sheet', 'Recognition for the clearest observation record and explanation.'],
      ['Station teamwork', 'Recognition for sharing roles and equipment effectively.'],
    ],
  },
  'Open Air Sessions': {
    hours: ['16:00', '20:00'],
    audience:
      'Open to campus students with individual passes. If you need a particular viewing position or need to leave between sets, ask an usher where to sit and which route to use.',
    challenges: [
      [
        'Acoustic opening',
        'The programme opens with short acoustic sets. Listen for how each act changes volume and arrangement to suit an outdoor audience.',
      ],
      [
        'Full-band block',
        'Student bands take the stage after a longer changeover. The host will announce the estimated start and explain where late arrivals should enter.',
      ],
      [
        'Audience Q&A',
        'The final conversation covers how campus performers rehearse, adapt their arrangements and find collaborators. Give questions to an usher during the last break.',
      ],
    ],
    agenda: [
      [
        '16:00 · Entry and seating',
        'Show your pass at the staffed gate. Ushers can point out the quiet area, accessible seats and exit routes.',
      ],
      [
        '16:30 · Acoustic sets',
        'Two short sets run with a short audience break in between. Wait for the host’s signal before crossing in front of the audience area.',
      ],
      [
        '17:45 · Band sets',
        'The crew checks microphones and equipment between acts. Keep the service walkway clear while performers move their gear.',
      ],
      [
        '19:30 · Closing conversation',
        'The host shares questions from the audience before closing the programme. Use the marked exits and collect your belongings.',
      ],
    ],
    policies: [
      [
        'Entry and re-entry',
        'Keep your pass available. If you return during a set, wait with the usher until they can direct you to a seat.',
      ],
      [
        'Recording and audience courtesy',
        'Follow each performer’s recording request. Leave flashes off and keep phones below the sightline of the people behind you.',
      ],
      [
        'Weather interruption',
        'Follow instructions from the stage crew if a set is paused. Event updates describe any revised start time or meeting location.',
      ],
    ],
    faq: [
      [
        'Can I come for a single set?',
        'Yes. The gate team can explain when you can enter or leave with minimal interruption.',
      ],
      [
        'Where can I sit farther from loudspeakers?',
        'Ask for the side viewing area or the seats at the back. The usher can also show you where to step out during a set.',
      ],
      [
        'Does this form register performers?',
        'This form is for the audience. Send performance and crew enquiries to the event desk.',
      ],
    ],
    questions: [
      'Which block are you planning to attend?',
      'Acoustic block, Band block, Full programme, Undecided',
      'Is there anything ushers should know to help you with seating?',
    ],
    desk: 'Audience desk at the theatre entrance',
  },
  'Half-Court Cup': {
    hours: ['14:00', '19:00'],
    audience:
      'Open to campus students in squads of exactly three. All skill levels can enter. Name a captain who can receive court updates and confirm each result with the score desk.',
    challenges: [
      [
        'Group games',
        'Play two short fixtures to establish your position in the group. Use the break between them to discuss how your squad handles substitutions of roles, rebounds and defensive assignments.',
      ],
      [
        'Knockout bracket',
        'The score desk publishes the bracket only after group results are confirmed. Qualified captains check the next match time and court before leaving the desk.',
      ],
      [
        'Final and recognition',
        'Finalists report to the main court. The desk also recognizes a team that consistently shows respect for opponents and officials.',
      ],
    ],
    agenda: [
      [
        '14:00 · Captain check-in',
        'Confirm the roster, squad spelling and first court assignment. Staff post any changes to the initial fixtures once all squads have arrived.',
      ],
      [
        '14:30 · Rules and warm-up',
        'Officials demonstrate the possession reset and check ball. The captain should confirm the timing, restart and tiebreak procedure before play.',
      ],
      [
        '15:00 · Group matches',
        'Report ten minutes ahead of each fixture. Both captains confirm the recorded score immediately after the game.',
      ],
      [
        '17:30 · Knockout rounds',
        'Qualified teams check the court board, warm up in the assigned area and listen for the marshal’s call.',
      ],
    ],
    policies: [
      [
        'Roster changes',
        'Bring all three rostered players to check-in. Raise an eligibility or roster issue before tip-off so the desk can settle it before play.',
      ],
      [
        'Disputes',
        'Let the official finish the call and restart. Captains should bring scorekeeping questions to the desk away from active play.',
      ],
      [
        'Court closures',
        'Stop play if a marshal closes the court due to rain or surface conditions. Wait for the revised fixture order before warming up again.',
      ],
    ],
    faq: [
      [
        'How are tied groups ranked?',
        'Check the fixture sheet for the applicable tiebreak order. The desk will explain the rule before the group games start.',
      ],
      [
        'Where can we warm up?',
        'The marshal will allocate space away from active courts. Keep the sidelines and court entry points clear.',
      ],
      [
        'Can friends watch?',
        'Spectators can use the marked viewing space if capacity permits. Only rostered players and staff enter during a fixture.',
      ],
    ],
    questions: [
      'How often has your team played together?',
      'First time, Occasionally, Weekly or more',
      'Enter the captain’s name and a backup squad name.',
    ],
    desk: 'Tournament score desk at the outdoor courts',
    recognition: [
      ['Cup champions', 'Team recognition for winning the main bracket.'],
      ['Fair play', 'Recognition for sportsmanship throughout the tournament.'],
    ],
  },
  'Golden Hour Field Notes': {
    hours: ['16:00', '19:00'],
    audience:
      'Open to individual campus students. A phone or dedicated camera is sufficient. Start in automatic mode if you are unfamiliar with exposure controls.',
    challenges: [
      [
        'Read the light',
        'Walk around one subject and notice the shift from front light to side light. Make a frame from each direction and check where the highlights and shadows retain detail.',
      ],
      [
        'Work the frame',
        'Photograph the same subject in a wide view, at mid distance and in close detail. Compare how much context each frame gives the viewer.',
      ],
      [
        'Build a short sequence',
        'Choose three photos that reveal a subject gradually. Try two sequences and explain which order gives the viewer the clearest understanding.',
      ],
    ],
    agenda: [
      [
        '16:00 · Camera check',
        'Practise locking focus and exposure, charge or swap batteries and make a baseline photograph before leaving the steps.',
      ],
      [
        '16:30 · Light and shadow',
        'Stop at the first landmark. Compare front-lit, side-lit and backlit views while keeping the subject fixed.',
      ],
      [
        '17:20 · Framing exercise',
        'Make several images within the same small area. Move your feet before zooming, then compare which features entered or left the edges.',
      ],
      [
        '18:15 · Review circle',
        'Select three frames and describe what each adds. The facilitator will share feedback on framing and exposure choices.',
      ],
    ],
    policies: [
      [
        'Consent and sharing',
        'Ask permission before photographing identifiable people. Ask again before including their work or likeness in a public recap.',
      ],
      [
        'Route and accessibility',
        'Use marked crossings and stay with the group. Tell the facilitator if you need to leave early, skip a stop or take a sheltered route.',
      ],
      [
        'Editing',
        'Keep a copy of the original for review. If you crop or change brightness, name the change and show how it affected the result.',
      ],
    ],
    faq: [
      [
        'Do I need a manual camera app?',
        'No. The opening exercise demonstrates the controls that are available on most phones and gives an automatic-mode option.',
      ],
      [
        'Can I keep my photos private?',
        'Yes. Describe a frame instead of sharing it, or show it only to the facilitator if you want individual feedback.',
      ],
      [
        'What if it rains?',
        'The facilitator switches to sheltered subjects and window light. Check the event updates for the meeting point.',
      ],
    ],
    questions: [
      'Which camera are you bringing?',
      'Phone, Digital camera, Both',
      'Name a lighting or composition problem you would like to practise.',
    ],
    desk: 'Photo walk facilitator and review circle host',
  },
  'Pocket Solar System': {
    hours: ['14:00', '17:00'],
    audience:
      'Open to individual campus students. Basic ratios are helpful and the facilitator works through one calculation at the start. Printed tables, measuring equipment and paper are supplied.',
    challenges: [
      [
        'Compare planet diameters',
        'Set a scale using a reference planet, then draw markers for the others. Notice how quickly the largest planet outgrows the smaller markers.',
      ],
      [
        'Compare orbits',
        'Use a separate distance scale and lay out orbit markers from the same starting point. Compare gaps between the inner and outer planets without confusing a diameter with a distance from the Sun.',
      ],
      [
        'Explain the trade-off',
        'Write a short caption for a visitor who expects the two models to use one scale. Describe what each model represents and what has been simplified.',
      ],
    ],
    agenda: [
      [
        '14:00 · Scale briefing',
        'Collect a worksheet and convert one distance into room units with the facilitator. Record the units beside the number.',
      ],
      [
        '14:30 · Diameter model',
        'Calculate the width of several planet markers. Check your answer with a neighbour before cutting the shapes.',
      ],
      [
        '15:30 · Orbit layout',
        'Agree on a second scale and measure each orbit marker from the same point. Ask the facilitator to check an unexpected distance.',
      ],
      [
        '16:25 · Caption and reflection',
        'Write a caption that explains one limitation and exchange it with a different table for feedback.',
      ],
    ],
    policies: [
      [
        'Shared materials',
        'Use cutters on the table, and leave shared rulers and tapes for the next group. Return any labelled reusable markers before you leave.',
      ],
      [
        'Units and rounding',
        'Record the scale factor, units and rounding for every marker. Another group should be able to reproduce your result.',
      ],
      [
        'Floor layout',
        'Keep passageways clear and wait for the facilitator to check positions before moving markers near another group.',
      ],
    ],
    faq: [
      [
        'How much maths is involved?',
        'The worksheet uses multiplication and unit conversion. Bring a calculator or follow a printed example at your table.',
      ],
      [
        'Can I take the model home?',
        'Take your paper markers and worksheet. Return the reusable labels and tools before you leave.',
      ],
      [
        'Does the model include Pluto?',
        'The main activity covers the eight planets. The extension discussion asks where to place dwarf planets on the orbit line.',
      ],
    ],
    questions: [
      'Which exercise are you most interested in?',
      'Planet sizes, Orbital distances, Both',
      'Would you like a printed worked example at your table?',
    ],
    desk: 'Workshop materials desk',
  },
  'Print Your Poster': {
    hours: ['13:00', '17:30'],
    audience:
      'Open to individual campus students, including first-time printmakers. Practice blocks, ink, scrap paper and shared tools are available. Bring a simple sketch or use the ideas at the materials table.',
    challenges: [
      [
        'Plan separate layers',
        'Split a sketch into two colours. Decide which negative space should remain open and mark the edge or corner that will align the layers.',
      ],
      [
        'Proof on scrap',
        'Print each block once to see where ink coverage or carved lines need adjustment. Mark the correction on the proof so you can compare it to the next attempt.',
      ],
      [
        'Produce a short edition',
        'Use the same paper guide and ink mix across several prints. Label the order and compare how layer placement and colour stay consistent.',
      ],
    ],
    agenda: [
      [
        '13:00 · Demonstration',
        'Watch a reversed design transfer, practice cut and one printing pass. The facilitator demonstrates how to set the paper guide.',
      ],
      [
        '13:45 · Sketch and carve',
        'Simplify your image into sturdy shapes with room around them. Have the facilitator look at one difficult cut before you begin.',
      ],
      [
        '15:15 · Two-colour proof',
        'Test the blocks separately and then together. Use scrap paper to adjust registration and colour balance.',
      ],
      [
        '16:30 · Edition and cleanup',
        'Make a small set and label its drying space. Put tools away, clean the roller and note your final ink mix.',
      ],
    ],
    policies: [
      [
        'Carving',
        'Use the mat and keep your free hand behind the tool. Stop if the block moves or the blade binds and ask the facilitator to check your setup.',
      ],
      [
        'Ink and cleaning',
        'Keep ink on the covered work surface. Use the studio’s designated washing and waste points for cleanup.',
      ],
      [
        'Artwork reuse',
        'Use your own design or one you have permission to reproduce. Credit any outside visual elements if you share the result publicly.',
      ],
    ],
    faq: [
      [
        'How detailed should the image be?',
        'Start with large shapes and open spaces between lines. The facilitator can help simplify a design so it prints clearly.',
      ],
      [
        'Can I bring my own paper?',
        'Yes. Bring a test sheet and compare it to the supplied paper before you use your good stock.',
      ],
      [
        'What if my prints are still wet at the end?',
        'Label the prints at the drying rack and ask the studio desk about collection before leaving.',
      ],
    ],
    questions: [
      'How much relief printing experience do you have?',
      'First workshop, Tried it once, Comfortable with basics',
      'What subject or motif would you like to draw?',
    ],
    desk: 'Design Studio materials and drying desk',
  },
  'Campus Data Stories': {
    hours: ['10:00', '17:00'],
    audience:
      'Open to campus students alone or in pairs. Use a spreadsheet, a scripting language or a visualization tool. All supplied records are fictional and beginners can start from the worksheet example.',
    challenges: [
      [
        'Explain a pattern',
        'Compare a campus metric across similar periods. Define which records belong in each group, then note how one unusual day might change the comparison.',
      ],
      [
        'Check a denominator',
        'Compare counts with proportions. Make a note about sample size and identify the groups where a small number of records can make the percentage misleading.',
      ],
      [
        'Design for a decision',
        'Choose a reader and a decision they might face. Show your chart to someone who has not seen the data and ask what they would do next based on the image alone.',
      ],
    ],
    agenda: [
      [
        '10:00 · Data audit',
        'Open the data dictionary and check dates, missing records and duplicate identifiers. Write the question and intended audience before you calculate anything.',
      ],
      [
        '11:15 · First chart',
        'Build a quick chart and a small table with the same values. Compare the numbers and write down any filters you applied.',
      ],
      [
        '14:00 · Peer reading',
        'Show the draft without explanation and listen for the reader’s first interpretation. Revise the headline, key or axis labels based on what they find.',
      ],
      [
        '16:00 · Submission',
        'Upload the chart and methods note. Verify the source is recoverable and add a caveat about one plausible alternative interpretation.',
      ],
    ],
    policies: [
      [
        'Data integrity',
        'Keep a copy of the supplied table. Record each exclusion, transformation and join that affects the result.',
      ],
      [
        'Interpretation',
        'Describe what is visible in the sample and which questions would need more evidence. Avoid inferring a cause from timing alone.',
      ],
      [
        'Readability',
        'Use units, readable contrast and direct labels. Give readers a text or shape cue wherever colour indicates a category.',
      ],
    ],
    faq: [
      [
        'Can I combine it with another source?',
        'Yes. Credit the outside records and explain how you joined or compared them. Use material you have permission to reuse.',
      ],
      [
        'Do I need a notebook?',
        'No. A reproducible calculation sheet or script is enough if it explains every displayed value.',
      ],
      [
        'Is a simple chart competitive?',
        'Yes. The rubric rewards sound evidence, clear explanation and a method another person can follow.',
      ],
    ],
    questions: [
      'Which tool will you use?',
      'Spreadsheet, Python or R, Visualization tool, Still deciding',
      'Write a campus question you would like to answer with data.',
    ],
    desk: 'Dataset and chart review desk',
    criteria: [
      ['Correctness', 35, 'Do the calculations follow from the selected records and denominators?'],
      [
        'Clarity',
        30,
        'Can the intended reader understand the main finding from the chart and its labels?',
      ],
      [
        'Reproducibility',
        25,
        'Can another student obtain the plotted values from the submitted material?',
      ],
      ['Judgment', 10, 'Does the note address uncertainty and one meaningful limitation?'],
    ],
    recognition: [
      ['Best data story', 'Showcase recognition for an accurate, clear and reproducible finding.'],
      [
        'Best visual explanation',
        'Recognition for a chart that helps readers interpret the evidence.',
      ],
    ],
  },
  'One-Minute Campus Film': {
    hours: ['10:00', '18:00'],
    audience:
      'Open to campus students alone or in groups of up to four. A phone is sufficient. Fiction, documentary and visual essay are all welcome if the finished export stays within one minute.',
    challenges: [
      [
        'An overlooked place',
        'Use a stairwell, courtyard edge or noticeboard as the subject of a visual essay. Show how light, sound or use changes between two moments.',
      ],
      [
        'A small routine',
        'Build a sequence around a familiar action. Use carefully chosen details to make the audience notice something they would normally pass by.',
      ],
      [
        'A single change',
        'Show a clear difference between the opening and closing image. Keep dialogue and locations simple enough that picture and sound can carry the story.',
      ],
    ],
    agenda: [
      [
        '10:00 · Pitch and storyboard',
        'Pitch the first image, change and final image. Identify permissions and assign responsibility for story, camera and sound.',
      ],
      [
        '11:00 · Shoot',
        'Record the core action, its surroundings and two useful details. Capture ambient sound and check the key clips before leaving the location.',
      ],
      [
        '14:30 · Rough-cut exchange',
        'Show a first cut to an unfamiliar viewer. Ask what changed and where they lost the thread, then revise one edit using that feedback.',
      ],
      [
        '16:30 · Export and screening',
        'Test picture, sound and captions in the exported file. Upload the video and credits, then bring a locally playable copy to the screening.',
      ],
    ],
    policies: [
      [
        'Permission',
        'Get approval for recognizable participants and restricted spaces. Credit licensed music, graphics, footage or sound effects according to the license.',
      ],
      [
        'Runtime',
        'Count opening titles and credits in the sixty seconds. Check the duration of the actual export and keep the description and longer credits with the submission.',
      ],
      [
        'Reviewer access',
        'Test the link outside your own account. Provide access to the exact screening version and make sure any captions can be enabled.',
      ],
    ],
    faq: [
      [
        'Are silent films eligible?',
        'Yes. Check that the sequence, framing and any text communicate the story clearly without dialogue.',
      ],
      [
        'Can I edit entirely on a phone?',
        'Yes. Export a file and check the display and audio on a second device if possible.',
      ],
      [
        'Can I include earlier footage?',
        'Identify any prior footage in the credits and explain what you filmed or edited during the challenge. Get permission for everything included.',
      ],
    ],
    questions: [
      'Which format do you plan to use?',
      'Fiction, Documentary, Visual essay, Still deciding',
      'Give a one-line idea and list any location or equipment support you need.',
    ],
    desk: 'Media Lab check-in and screening desk',
    criteria: [
      [
        'Story',
        35,
        'Does the film develop a subject and complete a meaningful change in sixty seconds?',
      ],
      ['Visual craft', 25, 'Do framing and editing make the action understandable?'],
      ['Sound and captions', 20, 'Are the sound choices and any captions clear and intentional?'],
      [
        'Originality',
        20,
        'Does the film reveal a fresh viewpoint or a detail viewers usually miss?',
      ],
    ],
    recognition: [
      ['Best one-minute film', 'Recognition for the highest combined panel score.'],
      ['Audience choice', 'Recognition based on the screening audience ballot.'],
    ],
  },
}
