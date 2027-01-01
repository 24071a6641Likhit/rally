type CampusDetails = {
  overview: string
  activity: string
  preparation: string
  instructions: string
  resource: { name: string; link: string; use: string }
  faq: { name: string; detail: string }
  deliverable?: string
}

export const campusDetails: Record<string, CampusDetails> = {
  'Campus Fix-It Sprint': {
    overview:
      'Choose a friction point you can explain in one sentence. Think about finding an available study room, reporting broken equipment, or coordinating club volunteers. Interview a teammate about the problem and trace the steps they take today.',
    activity:
      'Start with a one-page problem statement. By lunch, have one complete path through the prototype. Use the afternoon mentor check to cut features and test that path with someone outside your team. The demo should show how a student starts, completes and confirms the task.',
    preparation:
      'Bring one development laptop per team and make sure your local setup runs before check-in. Create a small synthetic dataset. Use fictional names and keep institute credentials, account tokens and real student records out of your submission.',
    instructions:
      'Check in with your teammates at the Innovation Hub. Identify a user and one task in the opening briefing. At the mentor check, show a running workflow. Before the final demos, test your setup instructions from a clean checkout.',
    resource: {
      name: 'GitHub guide to writing a README',
      link: 'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes',
      use: 'Use the README guide to give reviewers a clear project summary, setup steps and a short path through your demo.',
    },
    faq: {
      name: 'Can we use a design mockup?',
      detail:
        'Yes, to explain the interface. The scored demo should also show one task working with believable sample data.',
    },
    deliverable:
      'Submit a repository with setup instructions, a short summary of who the prototype helps, and a walkthrough showing one working campus task. Include any known limitations and sample data needed for review.',
  },
  'Night Sky Relay': {
    overview:
      'Each station asks you to make one observation and use it to rule out a possibility on the team star chart. Assign roles for navigation, observation and recording so everyone contributes. The end-of-trail puzzle depends on observations from all four stations.',
    activity:
      'Collect your map at the lawn entrance, then follow the station order marked on it. At each station, record an observation and ask the marshal to stamp your field sheet. At the final table, explain which observations support your answer.',
    preparation:
      'Bring a charged phone, closed shoes and a light layer. Use a dim red light near the telescopes. If clouds block a station, the marshal will hand out an observation card so teams can continue the trail.',
    instructions:
      'Meet at the marked entrance to the Observatory Lawn. Pick up a chart and pencil, split the roles within your group and follow the staffed route. Return shared equipment and hand in one field sheet per team.',
    resource: {
      name: 'Stellarium Web sky map',
      link: 'https://stellarium-web.org/',
      use: 'Try looking up a bright constellation and recognizing its shape as you zoom or change the viewing direction.',
    },
    faq: {
      name: 'Do I need to know constellations already?',
      detail:
        'No prior experience is needed. Each station has a clue card, and the opening briefing covers how to orient your chart.',
    },
  },
  'Open Air Sessions': {
    overview:
      'Come for a full programme of student performers, from short acoustic sets to bands with a full rhythm section. The stage crew will announce the next act during changeovers. An usher can direct you to a seat or an accessible viewing area.',
    activity:
      'The host opens with an introduction and explains how to move around the venue during the show. Sets run in blocks with short changeovers. If you need to leave and return, ask an usher where to re-enter.',
    preparation:
      'Bring water and dress for an outdoor event. Keep bags under your seat, give the performers space near the stage and ask permission before recording or posting close-up footage of another guest.',
    instructions:
      'Enter through the staffed theatre gate and show your pass. Use the indicated walkways between sets so the crew can move equipment safely.',
    resource: {
      name: 'WHO guidance on safe listening',
      link: 'https://www.who.int/activities/making-listening-safe',
      use: 'If you are sensitive to high volume, bring earplugs or ask an usher for a position farther from the speakers.',
    },
    faq: {
      name: 'Can I arrive between sets?',
      detail:
        'Yes. An usher can help you reach your seat without crossing in front of a performance.',
    },
  },
  'Half-Court Cup': {
    overview:
      'Teams play short half-court games with a quick reset between fixtures. Group results determine the knockout bracket. The score desk manages fixtures and records results, so appoint one captain to confirm your score after each game.',
    activity:
      'Warm up in the allocated space, check the fixture board and report together before tip-off. Officials will explain the possession reset, scoring and fouls in the opening briefing. Teams that advance should stay nearby until the bracket is posted.',
    preparation:
      'Bring water, court shoes and a light and dark top. Remove jewellery before playing. Raise scoring or fixture questions with the score desk through your captain.',
    instructions:
      'Check in all three players at the score desk and confirm the name on your first fixture. Listen for the court marshal’s call and confirm the recorded score before leaving the court.',
    resource: {
      name: 'FIBA 3x3 basketball',
      link: 'https://fiba3x3.com/',
      use: 'Review the format before arrival. The opening briefing covers the timing and local tournament rules used for this event.',
    },
    faq: {
      name: 'Can I sign up with fewer than three players?',
      detail:
        'The roster needs three players before the team can enter. Use the team directory to look for an available place.',
    },
  },
  'Golden Hour Field Notes': {
    overview:
      'Explore how the same campus subject changes with viewpoint, exposure and direction of light. The facilitator will show how to hold detail in bright areas, use a shadow deliberately and simplify a busy scene.',
    activity:
      'At the first stop, take a wide contextual frame. At the second, make a close detail and try a different exposure. At the last stop, compare three images side by side and explain which choice changed the story.',
    preparation:
      'Charge your phone or camera and free up storage. Wear comfortable shoes. Photograph people only with permission and avoid paths or buildings marked as restricted.',
    instructions:
      'Meet at the Library Steps with your camera ready. Follow the short campus route and pick three images you can share during the closing discussion.',
    resource: {
      name: 'Adobe guide to golden hour photography',
      link: 'https://www.adobe.com/creativecloud/photography/discover/golden-hour.html',
      use: 'Read the guide and try one frame with the light behind the subject and another with it coming from the side.',
    },
    faq: {
      name: 'Can I use a phone camera?',
      detail:
        'Yes. The exercises work with the default camera app. Exposure and focus controls are useful if your device offers them.',
    },
  },
  'Pocket Solar System': {
    overview:
      'The planets’ diameters and distances from the Sun change on very different scales. Your group will use real measurements to find a model that fits the room, then explore what is lost if you force both quantities onto one tabletop.',
    activity:
      'Convert a distance using the worksheet, mark a predicted planet position and compare it with the group model. Then build a second scale for planet sizes and explain why a single compact model can be misleading.',
    preparation:
      'Bring a pencil and a calculator or phone. Shared kits include measuring tape and printed markers. Reuse the materials where possible and return them to the labelled trays.',
    instructions:
      'Collect a worksheet and work at a shared table. Record your scale factor and units before placing markers. Compare your results with the facilitator before moving anything in the group model.',
    resource: {
      name: 'NASA solar system overview',
      link: 'https://science.nasa.gov/solar-system/',
      use: 'Browse the planet profiles and choose one measurement to compare with a neighbour before the workshop.',
    },
    faq: {
      name: 'Is this suitable for beginners?',
      detail:
        'Yes. The facilitator works through one scale conversion, and each table has a reference sheet.',
    },
  },
  'Print Your Poster': {
    overview:
      'Build a poster from a simple two-colour idea. Sketch the blocks as separate layers, plan which areas stay unprinted and leave room for alignment marks. The instructor will print a proof before the class starts its editions.',
    activity:
      'Make a small pencil sketch, transfer the shapes in reverse and carve after the tool demonstration. Test each layer on scrap paper, adjust using the proof and then print a small matched set.',
    preparation:
      'Wear clothes that can get ink on them. Use the carving mat and keep your free hand behind the cutting tool. Ask the instructor to check fine details before cutting around them.',
    instructions:
      'Pick up two practice blocks and test registration on scrap paper. Allow the first ink layer to set before printing the second. Clean the roller and return shared tools before leaving.',
    resource: {
      name: 'Tate introduction to printmaking',
      link: 'https://www.tate.org.uk/art/art-terms/p/printmaking',
      use: 'Look up relief printing and sketch an image that will still read clearly with only two ink colours.',
    },
    faq: {
      name: 'Do I need a finished design in advance?',
      detail:
        'No. Bring a rough idea if you have one. Simple shapes print well and leave more time to experiment.',
    },
  },
  'Campus Data Stories': {
    overview:
      'Use a fictional campus dataset to answer one question a student or organizer might ask. Check how the data was collected and which values are missing before deciding what to measure. Your chart should make the answer easy to explain aloud.',
    activity:
      'Write a question and decide which records belong in your analysis. Check units, filters and denominators, then try two chart formats. Ask another team what they infer without context and revise the headline and labels accordingly.',
    preparation:
      'Bring a laptop with a spreadsheet or plotting tool. Keep the sample source separate from your cleaned version. Record any filtering, recoding and assumptions so a reviewer can reproduce the finding.',
    instructions:
      'Collect the fictional dataset at check-in. Share a draft chart at the midpoint and bring one finished chart and a short methods note to the final review.',
    resource: {
      name: 'Datawrapper Academy',
      link: 'https://academy.datawrapper.de/',
      use: 'Compare chart types and look up how to write clear axis labels, annotations and source notes.',
    },
    faq: {
      name: 'Can I use a spreadsheet?',
      detail:
        'Yes. Any tool is fine as long as the submitted source and notes let another person reproduce your chart.',
    },
    deliverable:
      'Submit one readable chart, the relevant source data or a reference to the supplied dataset, and a short methods note with your question, filters, calculation and one limitation.',
  },
  'One-Minute Campus Film': {
    overview:
      'Tell a short story about a detail people pass every day. Build around one observation, one change and one closing image. A simple story with clear audio and deliberate framing will read well in a one-minute screening.',
    activity:
      'Start with a five-shot storyboard. Film the key action from two distances and record a little room tone. Assemble a rough cut, show it to someone who has not heard your pitch and trim any shot that repeats information.',
    preparation:
      'Charge your camera, clear storage and bring headphones for checking audio. Get permission for the people and locations you record. Use only music, sound and footage you have permission to include and keep a record of your credits.',
    instructions:
      'Meet at the Media Lab for the briefing. Shoot in approved areas, export the final cut and test playback with sound before the screening. Bring a copy that plays offline in case the network is busy.',
    resource: {
      name: 'YouTube Audio Library help',
      link: 'https://support.google.com/youtube/answer/3376882',
      use: 'If sourcing music or sound effects for a YouTube entry, check each track’s license and attribution requirements before using it.',
    },
    faq: {
      name: 'Can we film and edit entirely on a phone?',
      detail:
        'Yes. Export the finished video, check its duration and audio, and make sure the judges can open the link you submit.',
    },
    deliverable:
      'Submit a video link, a one-sentence synopsis and credits for contributors and any licensed material. Include captions where dialogue or important audio needs to be understood.',
  },
}
