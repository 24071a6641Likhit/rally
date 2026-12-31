import { z } from 'zod'
export const slugify = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 70)
    .replace(/^-|-$/g, '')
export const short = z.string().trim().max(180)
export const long = z.string().trim().max(9000)
export const url = z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(1600)])
const stamp = z.union([z.literal(''), z.iso.datetime({ local: true, precision: -1 }).length(16)])
export const image = z
  .string()
  .max(2800000)
  .regex(
    /^(?:data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[a-zA-Z0-9+/]+=*)?$/,
  )
export const pdf = z
  .string()
  .max(2800000)
  .regex(/^(?:data:application\/pdf;base64,JVBERi[a-zA-Z0-9+/]+=*)?$/)
/** @template {z.ZodRawShape} T
 * @param {T} shape */
const entries = (shape) => z.array(z.object(shape)).max(30).default([])
export const schema = z.object({
  slug: z
    .string()
    .max(72)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  tagline: short.default(''),
  type: short.default('Competition'),
  tags: short.default(''),
  banner: image.default(''),
  thumbnail: image.default(''),
  logo: image.default(''),
  alt: short.default(''),
  aboutImage: image.default(''),
  aboutAlt: short.default(''),
  accent: z.enum(['Pine', 'Slate', 'Clay', 'Ink']).default('Pine'),
  eligibility: long.default('Open to all students on campus.'),
  opens: stamp.default(''),
  visibility: z.enum(['Public', 'Private', 'Invite only']).default('Public'),
  audience: z.array(short).max(250).default([]),
  staff: z.record(short, z.enum(['Editor', 'Coordinator', 'Mentor'])).default({}),
  review: z.boolean().default(false),
  participants: z.boolean().default(false),
  updates: z.boolean().default(true),
  discussion: z.boolean().default(false),
  certificates: z.enum(['Off', 'Verified arrival', 'Submitted project']).default('Off'),
  gallery: z.boolean().default(false),
  leaderboard: z.boolean().default(false),
  contactName: short.default(''),
  phone: short.default(''),
  community: url.default(''),
  themes: entries({ name: short, detail: long, link: url }),
  awards: entries({
    name: short,
    amount: z.number().min(0).max(1e9),
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
    detail: long,
  }),
  criteria: entries({ name: short, detail: long, weight: z.number().min(1).max(100) }),
  experts: entries({ name: short, detail: short, link: url, image }),
  sponsors: entries({ name: short, detail: short, link: url, image }),
  resourceGuide: long.default(''),
  resources: entries({ name: short, link: url, file: pdf }),
  faqs: entries({ name: short, detail: long }),
  questions: entries({
    name: short,
    kind: z.enum(['Text', 'Choice', 'URL', 'PDF']),
    options: short,
    required: z.boolean(),
  }),
  stages: entries({
    name: short,
    detail: long,
    begins: stamp,
    ends: stamp,
    mode: z.enum(['In person', 'Live online', 'Asynchronous', 'Hybrid']),
    venue: short,
  }),
  mainLabel: short.default('Main session'),
  instructions: long.default(''),
  submissions: z.boolean().default(false),
  submitBy: stamp.default(''),
  submitFrom: stamp.default(''),
  brief: long.default(''),
  requireRepo: z.boolean().default(false),
  requireVideo: z.boolean().default(false),
  requireFile: z.boolean().default(false),
  judges: z.array(short).max(12).default([]),
})
export function initial(title, art = '') {
  const base = { slug: slugify(title) || 'event' }
  const samples = {
    cosmos: {
      type: 'Scavenger hunt',
      tagline: 'A night of stargazing, puzzles and a race across campus.',
      tags: 'Astronomy, Puzzles, Outdoors',
      participants: true,
      discussion: true,
      mainLabel: 'Star trail',
      instructions:
        'Meet at the observatory gate. Pick up your sky chart and collect a stamp at each telescope station.',
      themes: [
        {
          name: 'The missing constellation',
          detail:
            'Follow the observations in your field book. Plot the missing stars and identify the constellation before the final bell.',
          link: '',
        },
      ],
      awards: [
        {
          name: 'First place',
          amount: 10000,
          currency: 'INR',
          detail: 'Plus a private observatory session for the team.',
        },
        {
          name: 'Runner-up',
          amount: 5000,
          currency: 'INR',
          detail: 'A printed star atlas for each teammate.',
        },
      ],
      faqs: [
        {
          name: 'Do I need my own telescope?',
          detail: 'No. The club supplies shared telescopes and star charts at each station.',
        },
        {
          name: 'Can I join without a team?',
          detail: 'Yes. Choose an open team when you register, or start one and invite friends.',
        },
      ],
      resources: [
        {
          name: 'Explore the night sky with Stellarium',
          link: 'https://stellarium-web.org/',
          file: '',
        },
      ],
      criteria: [
        {
          name: 'Chart accuracy',
          detail: 'Correctly identified stars and constellations.',
          weight: 60,
        },
        { name: 'Trail completion', detail: 'Completed station challenges.', weight: 40 },
      ],
      contactName: 'Mira Das',
    },
    sonic: {
      type: 'Concert',
      tagline: 'Six campus bands. One open-air stage.',
      tags: 'Live music, Indie',
      accent: 'Clay',
    },
    build: {
      type: 'Hackathon',
      tagline: 'Turn a campus problem into a working prototype in eight hours.',
      tags: 'Software, Design, Prototyping',
      participants: true,
      accent: 'Slate',
      submissions: true,
      submitBy: '2027-01-09T18:00',
      submitFrom: '2027-01-09T10:00',
      requireRepo: true,
      gallery: true,
      leaderboard: true,
      brief: 'Share your repository and explain what you built for students.',
      judges: ['judge'],
      criteria: [
        { name: 'Campus impact', weight: 50, detail: 'How useful is the solution?' },
        {
          name: 'Execution',
          weight: 50,
          detail: 'Quality and completeness of the implementation.',
        },
      ],
      awards: [{ name: 'Best prototype', amount: 25000, currency: 'INR', detail: '' }],
    },
    court: {
      type: 'Tournament',
      tagline: 'Three on three. Take the court with your squad.',
      accent: 'Clay',
    },
    light: { type: 'Photo walk', tagline: 'Learn to shoot the last light of the day.' },
    orbit: { type: 'Workshop', tagline: 'The solar system, built to scale.' },
    ink: {
      type: 'Print workshop',
      tagline: 'A hands-on introduction to block printing.',
      accent: 'Clay',
    },
  }
  return schema.parse({ ...base, ...samples[art] })
}
