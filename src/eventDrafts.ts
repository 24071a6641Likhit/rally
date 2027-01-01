import type { Event, DraftSummary } from './model'

export type Draft = {
  form: Event
  customSlug: boolean
  updatedAt: number
  base?: number
  changeId?: string
}
export type RemoteDraft = { form: Event; customSlug: boolean; version: number; changeId: string }

function prefix(actor: string) {
  return 'rally-event-draft:' + encodeURIComponent(actor) + ':'
}

export function readDraft(actor: string, id: string): Draft | undefined {
  try {
    const raw = localStorage.getItem(prefix(actor) + id)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}

export function writeDraft(
  actor: string,
  id: string,
  form: Event,
  customSlug: boolean,
  expectedVersion: number | undefined,
  sync?: { base: number; changeId: string },
) {
  if (readDraft(actor, id)?.updatedAt !== expectedVersion) return
  const draft: Draft = {
    ...sync,
    form,
    customSlug,
    updatedAt: Math.max(Date.now(), (expectedVersion ?? 0) + 1),
  }
  localStorage.setItem(prefix(actor) + id, JSON.stringify(draft))
  return draft.updatedAt
}

export function removeDraft(actor: string, id: string, expectedVersion: number | undefined) {
  if (readDraft(actor, id)?.updatedAt !== expectedVersion) return false
  localStorage.removeItem(prefix(actor) + id)
  return true
}

export function newDrafts(actor: string) {
  try {
    const start = prefix(actor) + 'new-'
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(start))
      .flatMap((key) => {
        const id = key.slice(prefix(actor).length)
        const draft = readDraft(actor, id)
        return draft?.form?.id === 0 ? [{ id, ...draft }] : []
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}
type Edit = { form: Event; customSlug: boolean; changeId: string }
export type DraftUpdate = Edit & { draftId: string; draftVersion: number }
export async function uploadDraft(headers: Record<string, string>, edit: DraftUpdate): Promise<DraftSummary> {
  const res = await fetch('/api/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ action: 'autosave', ...edit }),
  })
  if (!res.ok) {
    const result = await res.json()
    throw new Error(result.error || 'Draft could not be saved.')
  }
  return res.json()
}

// Keep at most one request in flight. A newer edit replaces only unsent work.
export function draftQueue(
  draftId: string,
  version: number,
  upload: (edit: DraftUpdate) => Promise<DraftSummary>,
  report: (status: 'saving' | 'saved' | 'error', message: string) => void,
  committed: (draft: DraftSummary, last: boolean) => void,
) {
  let pending: Edit | undefined, active: Edit | undefined, running: Promise<boolean> | undefined
  async function drain() {
    report('saving', 'Saving…')
    try {
      while (active || pending) {
        if (!active) {
          active = pending
          pending = undefined
        }
        if (!active) break
        const result = await upload({ ...active, draftId, draftVersion: version })
        version = result.version
        active = undefined
        committed(result, !pending)
      }
      report('saved', 'Saved to Rally')
      return true
    } catch (e) {
      report(
        'error',
        e instanceof TypeError
          ? 'Offline. Reconnect to retry.'
          : e instanceof Error
            ? e.message
            : 'Save failed.',
      )
      return false
    }
  }
  function flush() {
    if (!active && !pending) return Promise.resolve(true)
    return (running ??= drain().finally(() => {
      running = undefined
    }))
  }
  return {
    push(edit: Edit) {
      pending = edit
      return flush()
    },
    flush,
    get version() {
      return version
    },
    get dirty() {
      return !!(pending || active)
    },
  }
}
