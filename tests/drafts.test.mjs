import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { snapshot } from '../server/read.mjs'
import { autosave, loadDraft } from '../server/drafts.mjs'
import { draftQueue } from '../src/eventDrafts.ts'

test('migration keeps similarly named clubs separate and binds saved draft recovery by event ID', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rally-club-migration-'))
  const file = join(dir, 'test.sqlite')
  const old = new DatabaseSync(file)
  old.exec(`
    CREATE TABLE people(id TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,club TEXT);
    CREATE TABLE events (
      id INTEGER PRIMARY KEY, owner TEXT REFERENCES people, club TEXT NOT NULL,
      title TEXT, category TEXT, art TEXT, venue TEXT, day TEXT, start TEXT, end TEXT,
      capacity INTEGER, minimum INTEGER, maximum INTEGER, description TEXT, rules TEXT,
      contact TEXT, status TEXT, reason TEXT DEFAULT '', mode TEXT DEFAULT 'In person', endDay TEXT, deadline TEXT
    );
    CREATE TABLE event_drafts (
      owner TEXT REFERENCES people,id TEXT,version INTEGER NOT NULL,changeId TEXT,
      updatedAt INTEGER NOT NULL,body TEXT,summary TEXT,PRIMARY KEY(owner,id)
    );
    INSERT INTO people VALUES
      ('first','First organizer','Organizer','Robotics'),
      ('second','Second organizer','Organizer','robotics'),
      ('desk','Verifier','Verifier','Robotics');
    INSERT INTO events(id,owner,club,title,status) VALUES
      (11,'first','Robotics','First event','Draft'),(12,'second','robotics','Second event','Draft');
    INSERT INTO event_drafts VALUES
      ('first','event-11',2,'previous',1,'{"form":{"site":{},"description":"Private first draft"}}','{"title":"First draft"}'),
      ('first','new-12345678-1234-1234-1234-123456789abc',3,'previous',2,'{"form":{"site":{}}}','{"title":"Personal copy"}');
  `)
  old.close()
  let store = openStore(file)
  t.after(() => {
    if (store.db.isOpen) store.db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const first = store.one("SELECT * FROM people WHERE id='first'")
  const second = store.one("SELECT * FROM people WHERE id='second'")
  const migrated = store.all('SELECT id,clubId FROM events ORDER BY id')
  assert.notEqual(migrated[0].clubId, migrated[1].clubId)
  assert.equal(store.one("SELECT count(*) n FROM club_members WHERE role='Lead'").n, 0)
  assert.equal(store.one("SELECT clubId FROM event_drafts WHERE id='event-11'").clubId, migrated[0].clubId)
  assert.equal(store.one("SELECT clubId FROM event_drafts WHERE id LIKE 'new-%'").clubId, null)
  assert.equal(loadDraft(store, first, 'event-11').form.description, 'Private first draft')
  assert.throws(() => loadDraft(store, second, 'event-11'), { status: 403 })
  assert.equal(store.one("SELECT event FROM event_assignments WHERE person='desk'").event, 11)
  assert.equal(store.one('SELECT slug FROM sites WHERE event=11').slug, 'first-event')
  store.run("DELETE FROM event_assignments WHERE event=11 AND person='first'")
  store.db.close()
  store = openStore(file)
  assert.throws(() => loadDraft(store, first, 'event-11'), { status: 403 })
  assert.deepEqual(store.all('PRAGMA foreign_key_check'), [])
})

test('upgrading removes old delegated access and keeps unpublished events as owner drafts', (t) => {
  const { form, input } = setup(t)
  const dir = mkdtempSync(join(tmpdir(), 'rally-role-migration-'))
  const file = join(dir, 'test.sqlite')
  let store = openStore(file, { fixtures: true })
  try {
    const organizer = store.one("SELECT * FROM people WHERE id='club'")
    const { event } = store.write(() =>
      mutate(store, organizer, { ...form, action: 'draft', event: undefined, draft: true }),
    )
    autosave(store, organizer, input)
    store.db.exec(`
      INSERT INTO people VALUES('office','Sample Reviewer','Reviewer',NULL),('former','Former Staff','Staff',NULL);
      INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created)
        VALUES('office','office@rally.example','unused',NULL,'{}','Reviewer',0),
              ('former','former@campus.example','unused',1,'{}','Staff',0);
      INSERT INTO login_sessions VALUES('old-session','tab','former',9999999999999);
      INSERT INTO history(actor,event,detail) VALUES('office',1,'Original publication');
      UPDATE sites SET config=json_set(config,'$.staff',json('{"former":"Coordinator"}')) WHERE event=1;
      UPDATE event_drafts SET body=json_set(body,'$.form.site.staff',json('{"former":"Editor"}'));
    `)
    store.run("UPDATE events SET status='Pending',reason='Existing feedback' WHERE id=?", event)
    store.db.close()
    store = openStore(file)
    assert.equal(store.one("SELECT 1 FROM identities WHERE person='office'"), undefined)
    assert.equal(store.one("SELECT role FROM people WHERE id='former'").role, 'Member')
    assert.equal(
      store.one("SELECT requested FROM identities WHERE person='former'").requested,
      'Organizer',
    )
    assert.equal(store.one("SELECT 1 FROM login_sessions WHERE person='former'"), undefined)
    assert.equal(
      store.one("SELECT actor FROM history WHERE detail='Original publication'").actor,
      'office',
    )
    assert.equal(store.one('SELECT status FROM events WHERE id=1').status, 'Live')
    assert.equal(store.one('SELECT status FROM events WHERE id=?', event).status, 'Draft')
    assert.equal(
      store.one('SELECT reason FROM events WHERE id=?', event).reason,
      'Existing feedback',
    )
    assert.equal(
      store.one("SELECT json_type(config,'$.staff') AS type FROM sites WHERE event=1").type,
      null,
    )
    assert.equal(loadDraft(store, organizer, input.draftId).form.site.staff, undefined)
    assert.deepEqual(store.all('PRAGMA foreign_key_check'), [])
  } finally {
    if (store.db.isOpen) store.db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

function setup(t) {
  const db = openStore()
  t.after(() => db.db.close())
  const actor = (id) => db.one('SELECT * FROM people WHERE id=?', id)
  const see = (id) => snapshot(db, actor(id))
  const send = (id, body) =>
    db.write(() =>
      body.action === 'autosave' ? autosave(db, actor(id), body) : mutate(db, actor(id), body),
    )
  const base = see('club').events[0]
  const form = {
    ...base,
    id: 0,
    title: 'Draft',
    day: '2027-02-01',
    endDay: '2027-02-01',
    deadline: '2027-01-20T00:00',
    site: { ...base.site, slug: 'draft-test' },
  }
  const input = {
    draftId: 'new-' + randomUUID(),
    draftVersion: 0,
    changeId: randomUUID(),
    form,
    customSlug: false,
    action: 'autosave',
  }
  return { db, see, actor, send, input, form }
}
test('autosaves are private, retry-safe and guarded against stale edits and deletion', (t) => {
  const { db, see, actor, send, input, form } = setup(t)
  const draftId = input.draftId
  const saved = send('club', input)
  assert.equal(saved.version, 1)
  assert.deepEqual(send('club', input), saved)
  assert.equal(see('club').drafts[0].title, 'Draft')
  assert.equal(see('club').drafts[0].form, undefined)
  assert.deepEqual(see('faculty').drafts, [])
  assert.equal(loadDraft(db, actor('music'), draftId), null)
  assert.throws(() => send('anika', input), /unavailable/)
  const edited = { ...input, changeId: randomUUID(), form: { ...form, title: '' }, draftVersion: 1 }
  send('club', edited)
  assert.throws(() => send('club', { ...edited, changeId: randomUUID() }), /changed/)
  assert.throws(() => send('club', { action: 'discardDraft', draftId, draftVersion: 1 }), /changed/)
  assert.equal(loadDraft(db, actor('club'), draftId).form.title, '')
  send('club', { action: 'discardDraft', draftId, draftVersion: 2 })
  assert.deepEqual(see('club').drafts, [])
  assert.throws(() => send('club', input), /changed/)
  assert.throws(() => send('club', edited), /changed/)
})
test('manual save consumes exactly the expected version and rolls back on validation failure', (t) => {
  const { db, see, actor, send, input, form } = setup(t)
  send('club', input)
  const save = { ...form, action: 'draft', draft: true, draftId: input.draftId, draftVersion: 1 }
  assert.throws(() => send('club', { ...save, draftVersion: 0 }), /changed/)
  assert.throws(
    () => send('club', { ...save, site: { ...form.site, slug: see('club').events[0].site.slug } }),
    /URL is taken/,
  )
  assert.ok(loadDraft(db, actor('club'), input.draftId))
  const { event } = send('club', save)
  assert.throws(() => send('club', save), /changed/)
  assert.deepEqual(see('club').drafts, [])
  const existing = see('club').events.find((e) => e.id === event)
  const edit = { ...input, draftId: 'event-' + event, form: { ...existing, title: 'updated' } }
  assert.throws(() => send('music', edit), /unavailable/)
  send('club', edit)
  const remove = { action: 'deleteEvent', event, status: 'Draft', revision: existing.revision }
  assert.throws(() => send('club', remove), /changed/)
  send('club', { ...remove, draftVersion: 1 })
  assert.throws(() => send('club', edit), /unavailable/)
  assert.deepEqual(see('club').drafts, [])
})
test('draft text, consumed draft IDs and bookmarks survive a database restart', (t) => {
  const { input } = setup(t)
  const dir = mkdtempSync(join(tmpdir(), 'rally-drafts-'))
  const file = join(dir, 'test.sqlite')
  const removed = { ...input, draftId: 'new-' + randomUUID(), changeId: randomUUID() }
  const description = 'A detailed engineering brief. '.repeat(5000)
  let store = openStore(file, { fixtures: true })
  const actor = (id) => store.one('SELECT * FROM people WHERE id=?', id)
  try {
    store.write(() => {
      autosave(store, actor('club'), { ...input, form: { ...input.form, description } })
      autosave(store, actor('club'), removed)
      mutate(store, actor('club'), {
        action: 'discardDraft',
        draftId: removed.draftId,
        draftVersion: 1,
      })
      mutate(store, actor('anika'), { action: 'bookmark', event: 1, saved: true })
    })
    store.db.close()
    store = openStore(file)
    assert.equal(loadDraft(store, actor('club'), input.draftId).form.description, description)
    assert.throws(() => store.write(() => autosave(store, actor('club'), removed)), /changed/)
    assert.deepEqual(snapshot(store, actor('anika')).saved, [1])
    assert.deepEqual(store.all('PRAGMA foreign_key_check'), [])
  } finally {
    if (store.db.isOpen) store.db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
test('bookmarks are account scoped and imports are idempotent', (t) => {
  const { see, send } = setup(t)
  send('anika', { action: 'importBookmarks', ids: [1, 1, 2] })
  send('anika', { action: 'importBookmarks', ids: [1, 1, 2] })
  send('anika', { action: 'bookmark', event: 1, saved: false })
  assert.deepEqual(see('anika').saved, [2])
  assert.deepEqual(see('lia').saved, [])
  assert.throws(() => send('club', { action: 'bookmark', event: 1, saved: true }), /unavailable/)
})
test('a slow upload is followed immediately by the latest edit and retries retain their change ID', async () => {
  const sent = []
  let release
  const slow = new Promise((resolve) => {
    release = resolve
  })
  const queue = draftQueue(
    'sample',
    0,
    async (edit) => {
      sent.push(edit)
      if (sent.length === 1) await slow
      if (sent.length === 2) throw new TypeError('offline')
      return { version: edit.draftVersion + 1 }
    },
    () => {},
    () => {},
  )
  const edit = (title) => ({ form: { title }, customSlug: false, changeId: randomUUID() })
  const first = queue.push(edit('one'))
  queue.push(edit('two'))
  queue.push(edit('three'))
  assert.equal(sent.length, 1)
  release()
  assert.equal(await first, false)
  assert.equal(queue.dirty, true)
  assert.equal(await queue.flush(), true)
  assert.equal(queue.version, 2)
  assert.deepEqual(
    sent.map((e) => e.form.title),
    ['one', 'three', 'three'],
  )
  assert.equal(sent[1].changeId, sent[2].changeId)
})

test('legacy judging fields are stripped on autosave, load and manual save', (t) => {
  const { db, send, actor, see, input } = setup(t)
  input.form.site.judges = ['judge']
  input.form.site.criteria = [{ name: 'Design', weight: 100, detail: 'Ease of use' }]
  input.form.site.leaderboard = true
  send('club', input)
  const { form } = loadDraft(db, actor('club'), input.draftId)
  assert.equal(form.site.criteria, undefined)
  assert.equal(form.site.judges, undefined)
  assert.equal(form.site.leaderboard, undefined)
  const { event } = send('club', {
    ...form,
    action: 'draft',
    draft: true,
    draftId: input.draftId,
    draftVersion: 1,
  })
  const saved = see('club').events.find((e) => e.id === event)
  assert.equal(saved.site.judges, undefined)
  assert.equal(saved.site.criteria, undefined)
  assert.equal(saved.site.leaderboard, undefined)
})
