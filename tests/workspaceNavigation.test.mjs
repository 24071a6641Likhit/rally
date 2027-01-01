import test from 'node:test'
import assert from 'node:assert/strict'
import { personalWorkspacePath } from '../src/workspaceNavigation.ts'

test('shared event links survive fallback to Personal, while management routes use home', () => {
  const base = 'https://campus.example'
  assert.equal(
    personalWorkspacePath(base + '/events/build-sprint?club=3#Registration'),
    '/events/build-sprint?club=personal#Registration',
  )
  assert.equal(
    personalWorkspacePath(base + '/events/build-sprint?from=inbox&club=3'),
    '/events/build-sprint?from=inbox&club=personal',
  )
  assert.equal(personalWorkspacePath(base + '/manage/3?club=3'), '/?club=personal')
})
