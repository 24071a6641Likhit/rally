import { z } from 'zod'
import { eventCopy, schema } from './site.js'

export const eventMode = z.enum(['In person', 'Live online', 'Asynchronous', 'Hybrid'])
export const eventMoment = z.iso.datetime({ local: true, precision: -1 }).length(16)
export const eventTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const positiveId = z.number().int().positive()
const eventForm = z.object({
  title: z.string().trim().min(1).max(60),
  category: z.enum(['Technical', 'Cultural', 'Sports', 'Workshop']),
  art: z.enum(['cosmos', 'sonic', 'build', 'court', 'orbit', 'light', 'ink']),
  day: z.iso.date(),
  endDay: z.iso.date().optional(),
  deadline: eventMoment.optional(),
  mode: eventMode.default('In person'),
  start: eventTime,
  end: eventTime,
  capacity: positiveId.max(5000),
  minimum: positiveId.max(8),
  maximum: positiveId.max(8),
  venue: z.string().trim().min(1).max(90),
  description: eventCopy.min(1),
  rules: eventCopy.default(''),
  site: schema.optional(),
  draft: z.boolean().default(false),
  revision: positiveId.optional(),
  contact: z.email().max(140),
})

export const publishEventForm = eventForm
export const draftEventForm = eventForm.extend({
  draft: z.literal(true),
  venue: z.string().max(90),
  description: z.string(),
  contact: z.string().max(140),
})

/** @typedef {(string|number)[]} FieldPath */
/** @param {Pick<z.infer<typeof publishEventForm>, 'day'|'endDay'|'end'|'deadline'|'rules'>} form
 * @param {z.infer<typeof schema>} site
 * @param {{live: boolean}} options */
export function publicationContentIssues(form, site, { live }) {
  /** @type {{path:FieldPath,message:string}[]} */
  const issues = []
  /** @param {unknown} condition @param {FieldPath} path @param {string} message */
  const invalid = (condition, path, message) => {
    if (condition) issues.push({ path, message })
  }
  invalid(!site.tagline.trim(), ['tagline'], 'Add a short summary.')
  invalid(!site.type.trim(), ['type'], 'Enter an event type.')
  invalid(!form.rules.trim(), ['rules'], 'Add the event rules.')
  invalid(!site.eligibility.trim(), ['eligibility'], 'Explain who can enter.')
  invalid(!site.mainLabel.trim(), ['mainLabel'], 'Name the main session.')
  invalid(site.banner && !site.alt.trim(), ['alt'], 'Describe the event banner for screen readers.')
  invalid(
    site.aboutImage && !site.aboutAlt.trim(),
    ['aboutAlt'],
    'Describe the overview image for screen readers.',
  )
  invalid(
    site.visibility !== 'Public' && !site.audience.length,
    ['audience'],
    'Select the students who can access this event.',
  )
  invalid(
    site.opens && form.deadline && site.opens >= form.deadline,
    ['opens'],
    'Open registration before the deadline.',
  )
  invalid(
    site.submissions && (!site.submitBy || (site.submitFrom && site.submitFrom >= site.submitBy)),
    ['submitBy'],
    'Set the submission deadline after submissions open.',
  )
  invalid(
    site.gallery && !site.submissions,
    ['submissions'],
    'Enable submissions to collect gallery entries.',
  )
  invalid(
    site.certificates === 'Submitted project' && !site.submissions,
    ['submissions'],
    'Enable submissions for project certificates.',
  )

  const groups = /** @type {const} */ ([
    'themes',
    'awards',
    'experts',
    'sponsors',
    'faqs',
    'resources',
    'questions',
    'stages',
  ])
  for (const group of groups) {
    if (group === 'stages' && live) continue
    const labels = {
      themes: 'challenge',
      awards: 'prize',
      experts: 'mentor or guest',
      sponsors: 'partner',
      faqs: 'FAQ',
      resources: 'resource',
      questions: 'registration question',
      stages: 'later round',
    }
    site[group].forEach((item, index) =>
      invalid(
        !item.name.trim(),
        [group, index, 'name'],
        'Enter a name for ' + labels[group] + ' ' + (index + 1) + '.',
      ),
    )
  }
  site.faqs.forEach((item, index) =>
    invalid(
      !item.detail.trim(),
      ['faqs', index, 'detail'],
      'Add an answer to FAQ ' + (index + 1) + '.',
    ),
  )
  site.resources.forEach((item, index) =>
    invalid(
      !item.file && !item.link,
      ['resources', index, 'link'],
      'Add a link or PDF to resource ' + (index + 1) + '.',
    ),
  )
  site.questions.forEach((item, index) =>
    invalid(
      item.kind === 'Choice' &&
        item.options.split(',').filter((option) => option.trim()).length < 2,
      ['questions', index, 'options'],
      'Add at least two options to registration question ' + (index + 1) + '.',
    ),
  )
  if (!live) {
    const mainEnd = (form.endDay || form.day) + 'T' + form.end
    site.stages.forEach((item, index) => {
      const label = 'later round ' + (index + 1)
      invalid(
        !item.begins || item.begins < mainEnd,
        ['stages', index, 'begins'],
        'Start ' + label + ' after the main session.',
      )
      invalid(
        !item.ends || item.ends <= item.begins,
        ['stages', index, 'ends'],
        'Set an end time for ' + label + '.',
      )
      invalid(!item.venue.trim(), ['stages', index, 'venue'], 'Add a venue for ' + label + '.')
    })
  }
  return issues
}
