import test from 'node:test'
import assert from 'node:assert/strict'
import { newDrafts, readDraft, removeDraft, writeDraft } from '../src/eventDrafts.ts'

test('deleting an autosave preserves other drafts and rejects stale tabs', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = {
    getItem(key) {
      return this[key] ?? null
    },
    setItem(key, value) {
      this[key] = value
    },
    removeItem(key) {
      delete this[key]
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const blank = { id: 0, title: '' }
  const first = writeDraft('club', 'new-1', blank, false)
  writeDraft('club', 'new-2', blank, false)
  writeDraft('music', 'new-1', blank, false)
  const latest = writeDraft('club', 'new-1', { ...blank, title: 'New title' }, false, first)
  assert.equal(removeDraft('club', 'new-1', first), false)
  assert.equal(readDraft('club', 'new-1').form.title, 'New title')
  assert.equal(removeDraft('club', 'new-1', latest), true)
  assert.equal(writeDraft('club', 'new-1', blank, false, latest), undefined)
  assert.deepEqual(
    newDrafts('club').map((draft) => draft.id),
    ['new-2'],
  )
  assert.deepEqual(
    newDrafts('music').map((draft) => draft.id),
    ['new-1'],
  )
})
