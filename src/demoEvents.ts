/// <reference types="vite/client" />
import voiceOverview from './eventCopy/twilio-voice-ai-hackathon/overview.md?raw'
import voiceRules from './eventCopy/twilio-voice-ai-hackathon/rules.md?raw'
import voiceResources from './eventCopy/twilio-voice-ai-hackathon/resources.md?raw'
import sprintOverview from './eventCopy/campus-fix-it-sprint/overview.md?raw'
import sprintRules from './eventCopy/campus-fix-it-sprint/rules.md?raw'
import sprintResources from './eventCopy/campus-fix-it-sprint/resources.md?raw'
import { initial } from '../shared/site'
import type { Event, Site } from './model'
import { campusDetails } from './demoEventDetails'
import { programmes } from './demoEventProgrammes'
import { demoHandbooks } from './demoEventHandbooks'

type Preset = Pick<Event, 'title' | 'category' | 'art' | 'venue'> & {
  pages?: { overview: string; rules: string; resources: string }
  description?: string
  rules?: string
  tagline: string
  type: string
  tags: string
  capacity: number
  maximum: number
}

export const demoEvents: Preset[] = [
  {
    title: 'Twilio Voice AI Hackathon',
    pages: { overview: voiceOverview, rules: voiceRules, resources: voiceResources },
    category: 'Technical',
    art: 'build',
    venue: 'Devpost and live phone calls',
    tagline: 'Build a voice agent someone would call twice.',
    type: 'Hackathon',
    tags: 'Voice AI, Twilio, LLMs',
    capacity: 100,
    maximum: 4,
  },
  {
    title: 'Campus Fix-It Sprint',
    pages: { overview: sprintOverview, rules: sprintRules, resources: sprintResources },
    category: 'Technical',
    art: 'build',
    venue: 'Innovation Hub',
    tagline: 'Prototype a fix for one everyday campus problem.',
    type: 'Hackathon',
    tags: 'Software, Design, Campus life',
    capacity: 72,
    maximum: 3,
  },
  {
    title: 'Night Sky Relay',
    category: 'Technical',
    art: 'cosmos',
    venue: 'Observatory Lawn',
    tagline: 'Solve star-chart clues across four observation stations.',
    type: 'Puzzle trail',
    tags: 'Astronomy, Puzzles, Outdoors',
    capacity: 48,
    maximum: 4,
    description:
      'Use shared telescopes and star charts to solve a trail of astronomy puzzles. Compare your observations at each station before attempting the final clue.',
    rules:
      'Check in as a group. Stay on marked paths and leave each station’s equipment for the next team. Bring a phone with a compass.',
  },
  {
    title: 'Open Air Sessions',
    category: 'Cultural',
    art: 'sonic',
    venue: 'Open Air Theatre',
    tagline: 'An afternoon of live sets by student musicians.',
    type: 'Concert',
    tags: 'Music, Live performance',
    capacity: 180,
    maximum: 1,
    description:
      'Hear student bands and solo performers play short sets outdoors. The running order leaves time for a short changeover between performances.',
    rules:
      'Show your Rally pass at the entrance. Keep walkways clear and follow crew instructions during changeovers.',
  },
  {
    title: 'Half-Court Cup',
    category: 'Sports',
    art: 'court',
    venue: 'Outdoor Courts',
    tagline: 'A 3-on-3 tournament with group games and knockouts.',
    type: 'Tournament',
    tags: 'Basketball, Teams',
    capacity: 36,
    maximum: 3,
    description:
      'Play short group games to seed the afternoon knockouts. The score desk will post the next fixture after each group finishes.',
    rules:
      'Register a roster of three. Wear court shoes and report to the score desk ten minutes before your match.',
  },
  {
    title: 'Golden Hour Field Notes',
    category: 'Workshop',
    art: 'light',
    venue: 'Library Steps',
    tagline: 'Practice composition and exposure on a guided photo walk.',
    type: 'Photo walk',
    tags: 'Photography, Composition',
    capacity: 24,
    maximum: 1,
    description:
      'Walk a short campus route and photograph one subject in three ways. The group will compare framing and exposure choices at the final stop.',
    rules:
      'A phone or camera is enough. Ask permission before photographing identifiable people and stay with the walking group.',
  },
  {
    title: 'Pocket Solar System',
    category: 'Workshop',
    art: 'orbit',
    venue: 'LH 204',
    tagline: 'Build a tabletop model to explore orbital scale.',
    type: 'Model-building workshop',
    tags: 'Space, Models, STEM',
    capacity: 30,
    maximum: 1,
    description:
      'Turn astronomical distances into a scale model you can build in a classroom. Compare the model’s predictions with a group demonstration.',
    rules: 'Kits are provided. Share tools at your table and return reusable materials at the end.',
  },
  {
    title: 'Print Your Poster',
    category: 'Cultural',
    art: 'ink',
    venue: 'Design Studio',
    tagline: 'Carve and print a two-colour poster by hand.',
    type: 'Print workshop',
    tags: 'Design, Printmaking',
    capacity: 20,
    maximum: 1,
    description:
      'Sketch a simple design, carve a printing block and pull a small edition. Instructors will demonstrate ink mixing and how to align the two colours.',
    rules:
      'Wear clothes you can get ink on. Follow the instructor’s tool demonstration before carving and clean your station after use.',
  },
  {
    title: 'Campus Data Stories',
    category: 'Technical',
    art: 'build',
    venue: 'Computer Lab',
    tagline: 'Find one useful story in a sample campus dataset.',
    type: 'Data challenge',
    tags: 'Data visualization, Analysis',
    capacity: 48,
    maximum: 2,
    description:
      'Work with a fictional campus dataset and explain one finding through a chart. Include the question you asked and the limits of the data.',
    rules:
      'Use the sample dataset and cite any external material. Submit a chart, its source data and a brief note on how to reproduce it.',
  },
  {
    title: 'One-Minute Campus Film',
    category: 'Cultural',
    art: 'light',
    venue: 'Media Lab',
    tagline: 'Make a 60-second film about an overlooked campus detail.',
    type: 'Film challenge',
    tags: 'Film, Storytelling, Editing',
    capacity: 40,
    maximum: 4,
    description:
      'Film a short story on campus with a phone or camera. Use the final session to screen the entries and discuss editing choices.',
    rules:
      'Keep your film at or under 60 seconds. Get permission from anyone who appears and use audio and footage you have permission to include.',
  },
]

const twilio: Partial<Site> = {
  eligibility:
    'Participants must meet the age and location requirements in the [official rules](https://twilio.devpost.com/rules). Teams and organizations should designate a representative.',
  themes: [
    {
      name: 'Track 1 · The Voice AI Agent',
      detail:
        'Build a hotline or agent that does useful work over a call, such as booking, dispatch or support. Pick a task where the caller can supply information, correct it and hear a clear outcome. Test interruptions, changed details and a tool call that fails. Use sample records when demonstrating a booking or support action.',
      link: '',
    },
    {
      name: 'Track 2 · The Voice-First NPC',
      detail:
        'Bring a fictional character to life over the phone. Give callers room to improvise and steer the conversation. A mystery host might reveal clues in a different order depending on what the caller asks. Define what the character knows, how it handles unexpected questions and how the caller reaches a satisfying stopping point.',
      link: '',
    },
  ],
  brief: `### Written entry
State who the caller is, which track the project enters and what a complete call accomplishes. Name the Twilio integration and the AI backend, then walk through one successful call and one point where the agent needs to recover or confirm a detail.

### Code and demo
Provide a public repository on GitHub, GitLab or Bitbucket with a visible open-source license, setup instructions and clear dependencies. Add a public YouTube demo under three minutes. Put the live call first, then show the effect of the interaction and briefly explain the role of Twilio and the model. Keep any architecture diagram separate and use it to clarify how the call, model and external tools connect.

### Judge access
Give judges a working number or a hosted outbound-call trigger. Include the dialling format, a short test script and any access instructions through the designated testing fields. Keep keys and production credentials out of the repository and public demo. Describe supported hours, known limits and any sample account needed to run the same interaction shown in the video.`,
  questions: [
    {
      name: 'Which track are you entering?',
      kind: 'Choice',
      options: 'The Voice AI Agent, The Voice-First NPC',
      required: true,
    },
    {
      name: 'Which Twilio voice integration will you use?',
      kind: 'Choice',
      options:
        'Agent Connect, Conversation Relay, Media Streams, Elastic SIP Trunking, Still deciding',
      required: true,
    },
    {
      name: 'Who calls your agent, and what should happen during a successful call?',
      kind: 'Text',
      options: '',
      required: true,
    },
    {
      name: 'Which model or orchestration framework are you planning to use?',
      kind: 'Text',
      options: '',
      required: false,
    },
  ],
  requireRepo: true,
  requireVideo: true,
  awards: [
    { name: 'Track 1 · First place', amount: 7500, currency: 'USD', detail: 'One winner.' },
    { name: 'Track 1 · Second place', amount: 3000, currency: 'USD', detail: 'One winner.' },
    { name: 'Track 2 · First place', amount: 7500, currency: 'USD', detail: 'One winner.' },
    { name: 'Track 2 · Second place', amount: 3000, currency: 'USD', detail: 'One winner.' },
    ...Array.from({ length: 6 }, (_, index) => ({
      name: 'Honorable mention ' + (index + 1),
      amount: 1500,
      currency: 'USD' as const,
      detail: 'Open to either track.',
    })),
  ],
  experts: [
    ['Anni Chen', 'Developer Evangelist'],
    ['Rishab Kumar', 'Developer Evangelist'],
    ['Anthony Dellavecchia', 'Developer Evangelist'],
    ['Kaelyn Chresfield', 'Developer Evangelist'],
    ['Lenore Files', 'Principal Product Marketing Manager'],
    ['Paul Kamp', 'Technical Editor-in-Chief'],
    ['Michael Carpenter', 'Senior Director, Product, Voice'],
    ['Nathaniel Okenwa', 'Senior Manager, Developer Evangelism'],
    ['Philip Borden', 'Senior Manager, Product Marketing'],
    ['Andy O’Dower', 'VP, Field CTO'],
    ['Rikki Singh', 'VP, R&D, Emerging Technologies'],
    ['Vanessa Thompson', 'VP, Revenue and Growth Marketing'],
  ].map(([name, detail]) => ({ name, detail, image: '', link: '' })),
  sponsors: [{ name: 'Twilio', detail: 'Sponsor', link: 'https://twilio.devpost.com/', image: '' }],
  resources: [
    { name: 'Twilio trial signup', link: 'https://www.twilio.com/try-twilio', file: '' },
    {
      name: 'Starter kits and office hours',
      link: 'https://twilio.devpost.com/resources',
      file: '',
    },
    { name: 'Official rules', link: 'https://twilio.devpost.com/rules', file: '' },
  ],
  faqs: [
    {
      name: 'How can judges try my agent?',
      detail:
        'Provide a callable Twilio number or a working outbound-call trigger and any test access instructions.',
    },
    {
      name: 'Is an architecture diagram required?',
      detail:
        'It is optional. Include one if it helps explain how the voice stack connects to your AI backend.',
    },
    {
      name: 'Which voice integrations can I use?',
      detail:
        'Use Conversation Relay, Agent Connect, Media Streams or Elastic SIP Trunking. The [Twilio starter kits](https://twilio.devpost.com/resources) cover common ways to connect a model to a live call.',
    },
    {
      name: 'Can I build on an existing project?',
      detail:
        'The supplied rules allow an existing project if you significantly update it during the submission period and explain what changed. See the [project requirements](https://twilio.devpost.com/rules).',
    },
  ],
  contactName: 'Devpost Support',
  community: 'https://discord.gg/bss29kMnG2',
}

export function fillDemoEvent(preset: Preset, base: Event, existingSlugs: string[]): Event {
  const { tagline, type, tags, pages, ...fields } = preset
  const voiceHackathon = preset.title === demoEvents[0].title
  const details = campusDetails[preset.title]
  const programme = programmes[preset.title]
  const handbook = demoHandbooks[preset.title]
  const [start, end] = programme?.hours ?? [base.start, base.end]
  const agenda = programme?.agenda
    .map(([name, detail]) => '- **' + name + '** — ' + detail)
    .join('\n')
  const submissions = voiceHackathon || Boolean(details?.deliverable)
  const site: Site = {
    ...initial(preset.title),
    tagline,
    type,
    tags,
    accent: preset.category === 'Technical' ? 'Slate' : 'Clay',
    mainLabel: submissions ? 'Build and submit' : type,
    instructions: voiceHackathon
      ? '### Build milestones\n1. Pick a track and write what a successful first call should achieve.\n2. Use a starter kit to make and receive a test call. Add the chosen model and try several turns before introducing outside tools.\n3. Test silence, a caller interrupting, a corrected detail and a tool failure. Check that the agent provides a recovery path.\n4. Run a clean test from the judge’s number or trigger. Record the live call first and then the architecture explanation.\n5. Review the public links and testing instructions before submitting.'
      : details.instructions + '\n\n### Session plan (IST)\n' + agenda,
    submissions,
    submitFrom: submissions ? base.day + 'T' + start : '',
    submitBy: submissions ? base.endDay + 'T' + end : '',
    brief: details?.deliverable ?? '',
    requireVideo: type === 'Film challenge',
    requireRepo: preset.title === 'Campus Fix-It Sprint',
    ...(programme && {
      eligibility: programme.audience,
      contactName: programme.desk,
      participants: preset.maximum > 1,
      gallery: submissions,
      certificates: submissions ? 'Submitted project' : 'Verified arrival',
      themes: programme.challenges.map(([name, detail]) => ({ name, detail, link: '' })),
      questions: [
        {
          name: programme.questions[0],
          kind: 'Choice',
          options: programme.questions[1],
          required: true,
        },
        { name: programme.questions[2], kind: 'Text', options: '', required: false },
      ],
      awards:
        programme.recognition?.map(([name, detail]) => ({
          name,
          amount: 0,
          currency: 'INR',
          detail,
        })) ?? [],
      resourceGuide: `### Before the event\n${details.resource.use}\n\n[Open the ${details.resource.name}](${details.resource.link})`,
      resources: [{ name: details.resource.name, link: details.resource.link, file: '' }],
      faqs: [details.faq, ...programme.faq.map(([name, detail]) => ({ name, detail }))],
    }),
    ...(voiceHackathon ? twilio : {}),
  }
  site.resourceGuide = pages?.resources ?? site.resourceGuide + '\n\n' + handbook.resources
  const slug = site.slug
  for (let suffix = 2; existingSlugs.includes(site.slug); suffix++) site.slug = slug + '-' + suffix

  return {
    ...base,
    ...fields,
    start,
    end,
    description:
      pages?.overview ??
      `${fields.description}\n\n### Get started\n${details.overview}\n\n### What you’ll do\n${details.activity}\n\n### Programme (IST)\n${agenda}\n\n[Prepare with ${details.resource.name}](${details.resource.link})\n\n${handbook.overview}`,
    rules:
      pages?.rules ??
      `${fields.rules}\n\n### Before you arrive\n${details.preparation}\n\n### Participation rules\n${programme.policies.map(([name, detail]) => '- **' + name + '** — ' + detail).join('\n')}${details.deliverable ? '\n\n### What to submit\n' + details.deliverable : ''}\n\n${handbook.rules}`,
    site,
    mode: voiceHackathon ? 'Asynchronous' : base.mode,
    minimum: preset.title === 'Half-Court Cup' ? 3 : 1,
    contact: voiceHackathon ? 'support@devpost.com' : 'events@example.org',
  }
}
