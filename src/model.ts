import { createContext, useContext } from 'react'
import type { schema } from '../shared/site'
import type { z } from 'zod'
export type Site = z.infer<typeof schema>
export type Project = {
  id: number
  round: number
  title: string
  summary: string
  repo: string
  video: string
  file: string
  locked: boolean
  marks?: number[]
  feedback?: string
  approved: number
  score: number | null
  reviews: number
  student: string
}
export type Person = {
  id: string
  name: string
  role: 'Student' | 'Reviewer' | 'Organizer' | 'Instructor' | 'Verifier' | 'Judge' | 'Staff'
  club: string
}
export type Event = {
  site: Site
  assignment?: string
  revision: number
  participants: number
  directory: { name: string; size: number }[]
  applications: { name: string; student: string; answers: string[]; state: string }[]
  application?: string
  certificate?: string
  scheduled?: { due: string; message: string; audience: string }[]
  posts: {
    id: number
    kind: string
    message: string
    name: string
    created: string
    parent: number | null
  }[]
  projects: Project[]
  results: { title: string; score: number; round: number }[]
  gallery: { title: string; summary: string; round: number }[]
  released?: string
  audit: { detail: string; created: string }[]
  id: number
  title: string
  club: string
  rounds: Round[]
  mode: string
  deadline: string
  endDay: string
  available: boolean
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
  section: string
  cancelled: number
  segment: string
}
type Window = { id: number; begins: string; ends: string }
export type Hit = Window & { title: string; event: number }
export type Round = Window & {
  instructions?: string
  event: number
  label: string
  venue: string
  mode: string
  primaryRound: number
  published: number
  closed?: string
  hits: Hit[]
}
export type Place = Window & {
  round: number
  event: number
  title: string
  label: string
  mode: string
  venue: string
  primaryRound: number
  status: string
  expires?: string
  hits: Hit[]
  canScan: boolean
  code?: string
  closed?: string
  scan?: { id: number; arrival: string; method: string; revoked?: string }
}
export type Row = {
  id: number
  event: number
  student: string
  name: string
  team: number
  ready: boolean
  duty: string
  start: string
  end: string
  places: Place[]
}
export type Source = Window & {
  scan: number
  scheduled: string
  finish: string
  title: string
  label: string
  club: string
  duty: string
  name: string
  student: string
  arrival: string
  full: boolean
  changed?: string
  closed?: string
}
export type Meeting = Slot & {
  students: { name: string; student: string; sources: Source[] }[]
  removed: Source[]
}
export const roll = (id: string) => 'DEMO-' + id.toUpperCase()
export const instant = (t: string) => date(t.slice(0, 10)) + ' · ' + time(t.slice(11))
export const range = (v: Window) =>
  instant(v.begins) +
  ' – ' +
  (v.ends.slice(0, 10) === v.begins.slice(0, 10) ? time(v.ends.slice(11)) : instant(v.ends))
type Notice = { id: number; event: number; message: string; seen: number; created: string }
export type State = {
  actor: Person
  accounts: Person[]
  events: Event[]
  teams: Team[]
  notices: Notice[]
  roster: Row[]
  sessions: Slot[]
  classes: Meeting[]
  now: string
  invites: { student: string; event: number; team: number; name: string }[]
}
export type Actions = {
  synced: string
  offline: boolean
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
