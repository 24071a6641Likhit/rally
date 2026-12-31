import { createContext, useContext } from 'react'
export type Person = {
  id: string
  name: string
  role: 'Student' | 'Reviewer' | 'Organizer' | 'Instructor'
  club: string
}
export type Event = {
  id: number
  title: string
  club: string
  owner: string
  art: string
  category: string
  day: string
  venue: string
  start: string
  end: string
  minimum: number
  maximum: number
  capacity: number
  taken: number
  description: string
  rules: string
  contact: string
  status: string
  reason: string
}
export type Team = {
  id: number
  event: number
  name: string
  size: number
  public: number
  members?: string
  need: string
  code?: string
  captain: string
  mine: number
}
export type Slot = {
  id: number
  course: string
  kind: string
  day: string
  start: string
  end: string
  instructor: string
  overlapStart: string
  overlapEnd: string
}
export type Row = {
  id: number
  event: number
  student: string
  name: string
  team: number
  ready: boolean
  delegated: number
  duty: string
  start: string
  end: string
  conflicts: Slot[]
  present: string
}
export type Case = Slot & {
  session: number
  name: string
  student: string
  event: number
  note: string
  registration: number
  status: string
  reason: string
  allowedStart?: string
  allowedEnd?: string
  duty: string
  dutyStart: string
  dutyEnd: string
  outcome?: string
  explanation?: string
  correction?: string
  present: string
  recorded: number
  log: { id: number; name: string; detail: string; created: string }[]
}
type Notice = { id: number; event: number; message: string; seen: number; created: string }
export type State = {
  actor: Person
  accounts: Person[]
  events: Event[]
  teams: Team[]
  notices: Notice[]
  roster: Row[]
  sessions: Slot[]
  requests: Case[]
  progress: { registration: number; status: string }[]
}
export type Actions = {
  send: (action: string, fields: object, success?: string) => Promise<boolean>
  busy: boolean
  open: (id: number) => void
  dismiss: () => void
  navigate: (page: string) => void
  saved: number[]
  save: (id: number) => void
  switchUser: (user: string) => void
}
export const Context = createContext<(State & Actions) | null>(null)
export function useApp() {
  return useContext(Context)!
}
export function date(d: string, long = false) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(long ? { year: 'numeric' } : {}),
  })
}
export function time(t: string) {
  const h = Number(t.slice(0, 2))
  return (h % 12 || 12) + t.slice(2) + (h < 12 ? ' AM' : ' PM')
}
export const span = (s: string, e: string) => time(s) + ' – ' + time(e)
export function fields(f: HTMLFormElement) {
  return Object.fromEntries(new FormData(f).entries()) as Record<string, string>
}
export const categories = ['Technical', 'Cultural', 'Sports', 'Workshop']
export const kinds = ['Lecture', 'Tutorial', 'Lab', 'Quiz', 'Exam']
export function size(e: Event) {
  return e.maximum === 1
    ? 'Individual'
    : (e.minimum === e.maximum ? e.minimum : e.minimum + '–' + e.maximum) + ' per team'
}
export const initials = (name: string) =>
  name
    .split(' ')
    .map((x) => x[0])
    .slice(-2)
    .join('')
export const stamp = (at: string) =>
  new Date(at.replace(' ', 'T') + 'Z').toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
