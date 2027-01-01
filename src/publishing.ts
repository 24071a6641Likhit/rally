import { slugify } from '../shared/site.js'
import { draftEventForm, publicationContentIssues, publishEventForm } from '../shared/publishing.js'
import type { Event } from './model'

export type EventTemplateSource = Pick<
  Event,
  | 'title'
  | 'day'
  | 'endDay'
  | 'start'
  | 'end'
  | 'deadline'
  | 'category'
  | 'art'
  | 'venue'
  | 'mode'
  | 'capacity'
  | 'minimum'
  | 'maximum'
  | 'description'
  | 'rules'
  | 'site'
> & { rounds?: Event['rounds'] }

function shifted(value: string, days: number) {
  if (!value) return ''
  return new Date(Date.parse(value + 'Z') + days * 86400000).toISOString().slice(0, 16)
}

export function suggestedDeadline(day: string, start: string, now: string) {
  const begins = Date.parse(day + 'T' + start + 'Z')
  if (!Number.isFinite(begins)) return ''
  const oneHourBefore = new Date(begins - 3600000).toISOString().slice(0, 16)
  return oneHourBefore > now ? oneHourBefore : day + 'T' + start
}

export function duplicateEvent(base: Event, source: EventTemplateSource, takenSlugs: string[]) {
  const stem = (source.site.slug || slugify(source.title) || 'event')
    .slice(0, 58)
    .replace(/-+$/, '')
  let index = 1
  let slug = stem + '-copy'
  while (takenSlugs.includes(slug)) slug = stem + '-copy-' + ++index
  const days = (Date.parse(base.day) - Date.parse(source.day)) / 86400000
  const endDay = shifted((source.endDay || source.day) + 'T00:00', days).slice(0, 10)
  const stages = (source.rounds ?? [])
    .filter((round) => !round.primaryRound)
    .map((round) => ({
      name: round.label,
      detail:
        round.instructions ||
        source.site.stages.find((stage) => stage.name === round.label)?.detail ||
        '',
      venue: round.venue,
      mode: round.mode as Event['site']['stages'][number]['mode'],
      begins: shifted(round.begins, days),
      ends: shifted(round.ends, days),
    }))
  return {
    ...base,
    title:
      source.title.length > 53 ? source.title.slice(0, 53) + ' (copy)' : source.title + ' (copy)',
    category: source.category,
    art: source.art,
    venue: source.venue,
    mode: source.mode,
    day: base.day,
    endDay,
    start: source.start,
    end: source.end,
    deadline: shifted(source.deadline || source.day + 'T09:00', days),
    capacity: source.capacity,
    minimum: source.minimum,
    maximum: source.maximum,
    description: source.description,
    rules: source.rules,
    site: {
      ...source.site,
      slug,
      audience: [],
      opens: shifted(source.site.opens, days),
      submitFrom: shifted(source.site.submitFrom, days),
      submitBy: shifted(source.site.submitBy, days),
      stages: stages.length
        ? stages
        : source.site.stages.map((stage) => ({
            ...stage,
            begins: shifted(stage.begins, days),
            ends: shifted(stage.ends, days),
          })),
      contactName: base.site.contactName,
      phone: base.site.phone,
      community: base.site.community,
    },
  }
}

const groupFor: Record<string, string> = {
  title: 'Edit page',
  tagline: 'Edit page',
  slug: 'Edit page',
  venue: 'Edit page',
  type: 'Edit page',
  description: 'Edit page',
  rules: 'Edit page',
  contact: 'Edit page',
  banner: 'Edit page',
  alt: 'Edit page',
  aboutImage: 'More page details',
  aboutAlt: 'More page details',
  eligibility: 'Schedule & registration',
  opens: 'Schedule & registration',
  audience: 'Schedule & registration',
  questions: 'Schedule & registration',
  day: 'Schedule & registration',
  start: 'Schedule & registration',
  end: 'Schedule & registration',
  deadline: 'Schedule & registration',
  capacity: 'Schedule & registration',
  minimum: 'Schedule & registration',
  maximum: 'Schedule & registration',
  stages: 'Schedule & registration',
  mainLabel: 'Schedule & registration',
  submitBy: 'Submissions',
  submitFrom: 'Submissions',
  brief: 'Submissions',
  submissions: 'Submissions',
  requireRepo: 'Submissions',
  requireFile: 'Submissions',
  requireVideo: 'Submissions',
  gallery: 'Access & tabs',
  certificates: 'Prizes',
  awards: 'Prizes',
  themes: 'More page details',
  resources: 'Resources & FAQs',
  faqs: 'Resources & FAQs',
  experts: 'People & partners',
  sponsors: 'People & partners',
  logo: 'More page details',
  thumbnail: 'More page details',
  community: 'More page details',
  phone: 'More page details',
  contactName: 'More page details',
  tags: 'More page details',
  instructions: 'Schedule & registration',
  resourceGuide: 'Resources & FAQs',
}

type Issue = { field: string; target: string; group: string; message: string }

export function publishingIssues(form: Event, now: string, live: boolean, draft = false) {
  const issues: Issue[] = []
  const invalid = (condition: unknown, path: (string | number)[], message: string) => {
    if (!condition) return
    const field = String(path[0])
    const target = path.join('.')
    if (!issues.some((issue) => issue.target === target))
      issues.push({ field, target, group: groupFor[field] ?? 'Edit page', message })
  }
  const begins = form.day + 'T' + form.start
  const ends = form.endDay + 'T' + form.end
  invalid(
    !form.title.trim() || form.title.trim().length > 60,
    ['title'],
    'Enter an event name of up to 60 characters.',
  )
  invalid(!form.day, ['day'], 'Choose a start date.')
  invalid(!form.start, ['start'], 'Choose a start time.')
  invalid(
    !form.endDay || !form.end || ends <= begins,
    ['end'],
    'Set an end after the session starts.',
  )
  invalid(
    !form.deadline || form.deadline > ends || (!draft && !live && form.deadline <= now),
    ['deadline'],
    'Choose a registration deadline by the session end. New events need a future deadline.',
  )
  invalid(
    !Number.isInteger(form.capacity) ||
      form.capacity < 1 ||
      form.capacity > 5000 ||
      form.capacity < form.taken,
    ['capacity'],
    'Set capacity between 1 and 5,000 and keep existing places.',
  )
  invalid(
    form.minimum > form.maximum,
    ['minimum'],
    'Set the minimum team size below or equal to the maximum.',
  )
  invalid(
    form.capacity >= 1 && form.maximum > form.capacity,
    ['maximum'],
    'Keep the maximum team size within capacity.',
  )
  if (!draft) {
    for (const issue of publicationContentIssues(form, form.site, { live })) {
      invalid(true, issue.path, issue.message)
    }
  }
  const result = (draft ? draftEventForm : publishEventForm).safeParse({ ...form, draft })
  if (!result.success) {
    for (const issue of result.error.issues) {
      const path = issue.path[0] === 'site' ? issue.path.slice(1) : issue.path
      const message =
        path[0] === 'contact'
          ? 'Enter a valid public contact email (up to 140 characters).'
          : path[0] === 'venue'
            ? 'Enter a venue or online platform of up to 90 characters.'
            : 'Check ' +
              path.map((part) => (typeof part === 'number' ? part + 1 : String(part))).join(' → ') +
              '. ' +
              issue.message
      invalid(
        true,
        path.map((part) => (typeof part === 'symbol' ? String(part) : part)),
        message,
      )
    }
  }
  return issues
}
