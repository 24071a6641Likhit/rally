import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initial } from '../shared/site.js'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { workspaceActor, changeClub, previewClubTemplate } from '../server/clubs.mjs'
import { previewPublishingSlug } from '../server/sites.mjs'
import { autosave, loadDraft } from '../server/drafts.mjs'
import { snapshot } from '../server/read.mjs'
import { duplicateEvent, publishingIssues, suggestedDeadline } from '../src/publishing.ts'

const now = '2027-01-08T16:20'
const workshop = {
  id: 0,
  revision: 1,
  title: 'Telescope workshop',
  category: 'Workshop',
  art: 'cosmos',
  venue: 'Observatory classroom',
  day: '2027-01-15',
  endDay: '2027-01-15',
  start: '14:00',
  end: '16:00',
  deadline: suggestedDeadline('2027-01-15', '14:00', now),
  mode: 'In person',
  capacity: 30,
  minimum: 1,
  maximum: 1,
  taken: 0,
  description: 'Practice setting up a telescope.',
  rules: 'Follow the instructor.',
  contact: 'club@test.example',
  site: { ...initial('Telescope workshop'), tagline: 'A hands-on workshop.' },
}

test('the workshop defaults its deadline and publication review returns multiple actionable fields', (t) => {
  assert.equal(workshop.deadline, '2027-01-15T13:00')
  assert.equal(suggestedDeadline('2027-01-15', '00:30', now), '2027-01-14T23:30')
  const incomplete = {
    ...workshop,
    contact: '',
    rules: '',
    capacity: 0,
    site: { ...workshop.site, visibility: 'Private', tagline: '' },
  }
  assert.deepEqual(
    publishingIssues(incomplete, now, false).map(({ field, group }) => [field, group]),
    [
      ['capacity', 'Schedule & registration'],
      ['tagline', 'Edit page'],
      ['rules', 'Edit page'],
      ['audience', 'Schedule & registration'],
      ['contact', 'Edit page'],
    ],
  )
  assert.deepEqual(publishingIssues(workshop, now, false), [])
  const store = openStore()
  t.after(() => store.db.close())
  const club = store.one("SELECT * FROM people WHERE id='club'")
  const result = store.write(() => mutate(store, club, { ...workshop, action: 'create' }))
  const live = snapshot(store, club).events.find((event) => event.id === result.event)
  assert.equal(live.status, 'Live')
  assert.equal(live.capacity, 30)
})

test('publication review shares format validation with publication and identifies individual inputs', (t) => {
  const store = openStore()
  t.after(() => store.db.close())
  const lead = workspaceActor(store, store.one("SELECT * FROM people WHERE id='club'"))
  for (const [field, value] of [
    ['contact', 'public@invalid.c'],
    ['venue', 'x'.repeat(91)],
  ]) {
    const invalid = { ...workshop, [field]: value }
    assert.ok(publishingIssues(invalid, now, false).some(({ target }) => target === field))
    assert.throws(
      () => store.write(() => mutate(store, lead, { ...invalid, action: 'create' })),
      (error) => error.issues?.some(({ path }) => path[0] === field),
    )
  }
  const issues = publishingIssues(
    {
      ...workshop,
      site: {
        ...workshop.site,
        faqs: Array.from({ length: 5 }, (_, index) => ({
          name: 'Question ' + index,
          detail: index === 4 ? '' : 'Answer',
        })),
        resources: [
          { name: 'Setup guide', link: '', file: '' },
          { name: 'Starter files', link: 'invalid', file: '' },
        ],
        questions: [{ name: 'Preferred team', kind: 'Choice', options: 'One', required: true }],
        stages: [{ name: 'Final', detail: '', begins: '', ends: '', venue: '', mode: 'In person' }],
      },
    },
    now,
    false,
  )
  for (const target of [
    'faqs.4.detail',
    'resources.0.link',
    'resources.1.link',
    'questions.0.options',
    'stages.0.begins',
    'stages.0.ends',
    'stages.0.venue',
  ])
    assert.ok(
      issues.some((issue) => issue.target === target),
      target,
    )
  assert.equal(previewPublishingSlug(store, lead, { slug: workshop.site.slug }).available, true)
  const { event } = store.write(() => mutate(store, lead, { ...workshop, action: 'create' }))
  assert.equal(previewPublishingSlug(store, lead, { slug: workshop.site.slug }).available, false)
  assert.equal(
    previewPublishingSlug(store, lead, { slug: workshop.site.slug, event }).available,
    true,
  )
  assert.throws(() => previewPublishingSlug(store, lead, { slug: workshop.site.slug, event: 2 }), {
    status: 403,
  })
  assert.throws(() => store.write(() => mutate(store, lead, { ...workshop, action: 'create' })), {
    status: 409,
  })
})

test('sharing a restricted template requires a fresh preview and legacy copies stay lead-only', (t) => {
  const store = openStore()
  t.after(() => store.db.close())
  const lead = workspaceActor(store, store.one("SELECT * FROM people WHERE id='club'"))
  const club = lead.workspaceId
  store.run("INSERT INTO club_members VALUES(?, 'lia', 'Organizer')", club)
  const organizer = workspaceActor(
    store,
    store.one("SELECT * FROM people WHERE id='lia'"),
    String(club),
  )
  const { event } = store.write(() =>
    mutate(store, lead, {
      ...workshop,
      action: 'create',
      site: {
        ...workshop.site,
        visibility: 'Private',
        audience: ['anika'],
        resources: [
          { name: 'Restricted handbook', link: 'https://example.test/private', file: '' },
        ],
      },
    }),
  )
  const input = { action: 'clubTemplate', club, fromEvent: event, name: 'Reusable workshop' }
  const save = (data) => store.write(() => changeClub(store, lead, data))
  const preview = () => previewClubTemplate(store, lead, club, { event })
  assert.throws(() => save(input), { status: 409 })
  assert.throws(() => previewClubTemplate(store, organizer, club, { event }), { status: 403 })
  const before = preview()
  assert.equal(before.content.venue, workshop.venue)
  assert.equal(before.content.description, workshop.description)
  assert.equal(before.content.site.resources[0].link, 'https://example.test/private')
  assert.deepEqual(before.content.site.audience, [])
  store.run('UPDATE events SET description=? WHERE id=?', 'Updated restricted description', event)
  assert.throws(() => save({ ...input, reviewToken: before.token }), { status: 409 })
  save({ ...input, reviewToken: preview().token })
  assert.ok(snapshot(store, organizer).workspace.templates.some(({ name }) => name === input.name))
  store.run('UPDATE club_templates SET sharingReviewed=0 WHERE club=? AND name=?', club, input.name)
  assert.ok(
    snapshot(store, lead).workspace.templates.some(
      ({ name, leadOnly }) => name === input.name && leadOnly,
    ),
  )
  assert.ok(!snapshot(store, organizer).workspace.templates.some(({ name }) => name === input.name))
})

test('live page edits preserve the current operational schedule when venue changes between review and save', (t) => {
  const store = openStore()
  t.after(() => store.db.close())
  const lead = workspaceActor(store, store.one("SELECT * FROM people WHERE id='club'"))
  const write = (action) => store.write(() => mutate(store, lead, action))
  const { event } = write({ ...workshop, action: 'create' })
  const old = snapshot(store, lead).events.find(({ id }) => id === event)
  const [round] = old.rounds
  write({
    action: 'changeVenue',
    event,
    round: round.id,
    revision: round.revision,
    venueRevision: round.venueRevision,
    audience: 'Session',
    reason: 'Room unavailable',
    venue: 'Seminar hall',
  })
  const revise = {
    ...old,
    action: 'revise',
    event,
    description: 'Updated telescope setup instructions.',
  }
  assert.throws(() => write(revise), { status: 409 })
  write({ ...revise, keepSchedule: true, keepDeadline: true })
  const updated = snapshot(store, lead).events.find(({ id }) => id === event)
  assert.equal(updated.venue, 'Seminar hall')
  assert.equal(updated.description, revise.description)
  assert.equal(updated.rounds[0].venue, 'Seminar hall')
  assert.equal(updated.rounds[0].revision, round.revision)
})

test('full competition survives autosave, reopening, publication and safe reuse without judging', (t) => {
  const store = openStore(':memory:', { fixtures: true })
  t.after(() => store.db.close())
  const club = workspaceActor(store, store.one("SELECT * FROM people WHERE id='club'"))
  const hackathon = {
    ...workshop,
    title: 'Campus Observatory Team Challenge',
    category: 'Technical',
    capacity: 48,
    minimum: 2,
    maximum: 4,
    deadline: '2027-01-15T08:30',
    start: '10:00',
    end: '17:00',
    site: {
      ...workshop.site,
      slug: 'observatory-team-challenge',
      visibility: 'Private',
      audience: ['anika'],
      submissions: true,
      submitFrom: '2027-01-15T11:00',
      submitBy: '2027-01-15T16:00',
      requireRepo: true,
      questions: [{ name: 'What will you build?', required: true, options: '', kind: 'Text' }],
      stages: [
        {
          name: 'Final',
          begins: '2027-01-15T17:30',
          ends: '2027-01-15T18:00',
          mode: 'In person',
          venue: 'Main Hall',
          detail: 'Bring the prototype.',
        },
      ],
      awards: [{ name: 'First prize', amount: 1000, currency: 'INR', detail: '' }],
      resources: [{ name: 'Brief', link: 'https://example.org/brief', file: '' }],
      gallery: true,
    },
  }
  const draftId = 'new-' + randomUUID()
  assert.deepEqual(publishingIssues(hackathon, now, false), [])
  const saved = store.write(() =>
    autosave(store, club, {
      draftId,
      draftVersion: 0,
      changeId: randomUUID(),
      customSlug: true,
      form: hackathon,
    }),
  )
  const restored = loadDraft(store, club, draftId)
  const { event } = store.write(() =>
    mutate(store, club, {
      ...restored.form,
      action: 'create',
      draftId,
      draftVersion: saved.version,
    }),
  )
  const source = snapshot(store, club).events.find((item) => item.id === event)
  assert.equal(source.site.awards[0].amount, 1000)
  assert.equal(source.rounds[1].instructions, 'Bring the prototype.')
  assert.equal(source.site.judges, undefined)
  assert.deepEqual(source.site.questions, hackathon.site.questions)
  assert.equal(source.site.requireRepo, true)
  assert.equal(source.site.gallery, true)
  assert.equal(
    snapshot(store, store.one("SELECT * FROM people WHERE id='lia'")).events.some(
      (item) => item.id === event,
    ),
    false,
  )

  const blank = {
    ...workshop,
    day: '2027-02-01',
    endDay: '2027-02-01',
    projects: [],
    audit: [],
    roster: [],
  }
  const copy = duplicateEvent(
    blank,
    { ...source, projects: [{ title: 'Private submission' }], released: 'prior' },
    [source.site.slug, source.site.slug + '-copy'],
  )
  assert.equal(copy.id, 0)
  assert.equal(copy.site.slug, source.site.slug + '-copy-2')
  assert.equal(copy.site.visibility, 'Private')
  assert.deepEqual(copy.site.audience, [])
  assert.deepEqual(copy.projects, [])
  assert.equal(copy.released, undefined)
  assert.equal(copy.deadline, '2027-02-01T08:30')
  assert.equal(copy.site.stages[0].begins, '2027-02-01T17:30')
  assert.deepEqual(copy.site.resources, source.site.resources)
  assert.equal(copy.contact, blank.contact)

  store.write(() =>
    changeClub(store, club, {
      action: 'clubTemplate',
      club: club.workspaceId,
      fromEvent: event,
      name: 'Competition template',
      reviewToken: previewClubTemplate(store, club, club.workspaceId, { event }).token,
    }),
  )
  const template = snapshot(store, club).workspace.templates[0]
  assert.equal(template.eventForm.maximum, 4)
  assert.equal(template.eventForm.site.stages[0].detail, 'Bring the prototype.')
  assert.deepEqual(template.eventForm.site.audience, [])
  assert.equal(template.eventForm.site.judges, undefined)
  assert.equal(template.eventForm.contact, undefined)
  assert.equal(template.eventForm.projects, undefined)
})
