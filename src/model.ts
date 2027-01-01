import { createContext, useContext } from 'react'
import type { schema } from '../shared/site'
import type { z } from 'zod'
export type Site = z.infer<typeof schema>
export type Project = {
  revision: number
  id: number
  round: number
  title: string
  summary: string
  repo: string
  video: string
  file: string
  fileName?: string
  created?: string
  locked: boolean
  approved?: number
  student?: string
  submitterName?: string
  teamName?: string
}
export type Person = {
  id: string
  name: string
  role: 'Student' | 'Organizer' | 'Instructor' | 'Verifier' | 'Administrator' | 'Member'
  club: string
}
export type Event = {
  clubId?: number
  canManage?: boolean
  canVerify?: boolean
  assignments?: { person: string; role: 'Organizer' | 'Verifier' }[]
  site: Site
  revision: number
  contentRevision?: number
  participants: number
  directory: { name: string; size: number }[]
  applications: { name: string; student: string; answers: string[]; state: string }[]
  application?: string
  certificate?: string
  scheduled?: { due: string; message: string; audience: string }[]
  alerts?: EventAlert[]
  posts: {
    id: number
    kind: string
    message: string
    name: string
    created: string
    parent: number | null
  }[]
  projects: Project[]
  gallery: { title: string; summary: string; round: number }[]
  released?: string
  galleryReleased?: string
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
  memberList?: { id: string; name: string }[]
  members?: string
  need: string
  code?: string
  captain: string
  mine: number
}
export type Slot = {
  id: number
  revision: number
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
  revision: number
  venueRevision?: number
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
  scan?: { id: number; arrival: string; method: string; venue?: string; revoked?: string }
}
export type Row = {
  rollNumber?: string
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
  students: { rollNumber?: string; name: string; student: string; sources: Source[] }[]
}
export type AcademicPerson = Pick<Person, 'id' | 'name' | 'role'> & {
  email?: string | null
  facultyId?: string | null
  studentRoll?: string | null
  profileRoll?: string | null
}
export type EnrollmentRange = {
  id: number
  revision: number
  student: string
  course: string
  section: string
  effectiveFrom: string
  effectiveUntil: string
}
export const roll = (id: string) => 'ID ' + id.slice(-8).toUpperCase()
export const instant = (t: string) => date(t.slice(0, 10)) + ' · ' + time(t.slice(11))
export const range = (v: Window) =>
  instant(v.begins) +
  ' – ' +
  (v.ends.slice(0, 10) === v.begins.slice(0, 10) ? time(v.ends.slice(11)) : instant(v.ends))
type Notice = {
  id: number; event: number; message: string; seen: number; created: string
  alertId?: number; subject?: string; supersededBy?: number; acknowledged?: string; obsolete?: boolean
}
export type EventAlert = {
  id: number; round?: number; kind: string; subject: string; message: string; audience: string
  due: string; published?: string; cancelled?: string; supersededBy?: number; revision: number
  followedUp?: string; author: string; editor?: string; editedAt?: string; canFollowUp: boolean
  recipients: {
    person: string; name: string; status: string; acknowledged?: string; sentAt?: string; generation: number; reminderRequested: number
  }[]
}
export type ManagedAccount = Person & {
  email: string
  verifiedAt: number | null
  requested: Person['role']
  revision: number
}
export type Profile = Pick<
  ManagedAccount,
  'name' | 'email' | 'verifiedAt' | 'revision' | 'requested'
> & {
  phone: string
  branch: string
  institution: string
  programme: string
  graduationYear: string
  studyYear: string
  rollNumber: string
}
export type DraftSummary = Pick<Event, 'title' | 'day' | 'venue' | 'art'> & {
  id: string
  version: number
  changeId: string
  updatedAt: number
}
export type State = {
  workspaces: { id: number; name: string; role: ClubRole; viewRole: 'Organizer' | 'Verifier' }[]
  campusRole: Person['role']
  workspace?: ClubWorkspace
  clubs?: { id: number; name: string; leads: { person: string; name: string }[]; members: ClubMember[] }[]
  saved: number[]
  drafts: DraftSummary[]
  profile: Profile
  users?: ManagedAccount[]
  simulated: boolean
  inAppOnly?: boolean
  actor: Person
  accounts: Person[]
  events: Event[]
  teams: Team[]
  notices: Notice[]
  roster: Row[]
  sessions: Slot[]
  academicPeople?: AcademicPerson[]
  enrollmentRanges?: EnrollmentRange[]
  datedEnrollmentRecords?: { meeting: number; student: string }[]
  classes: Meeting[]
  now: string
  invites: {
    requestId: string
    captainName: string
    studentName: string
    student: string
    event: number
    team: number
    name: string
  }[]
  emailInvites: { id: number; team: number; event: number; name: string; email: string | null; expires: string; mailStatus: string }[]
}
export type Actions = {
  requestHeaders: Record<string, string>
  slot: string
  draftSaved: (draft: DraftSummary) => void
  synced: string
  offline: boolean
  send: (action: string, fields: object, success?: string) => Promise<boolean>
  busy: boolean
  open: (id: number, registration?: boolean) => void
  navigate: (page: string, draftId?: string) => void
  save: (id: number) => void
}
export type ClubRole = 'Lead' | 'Organizer' | 'Member'
export type ClubMember = { person: string; name: string; role: ClubRole }
export type ClubTemplate = {
  id: number; name: string; tagline: string; description: string; rules: string; revision: number
  eventForm?: import('./publishing').EventTemplateSource
}
export type ClubWorkspace = {
  id: number
  name: string
  role: ClubRole
  canCreate: boolean
  contact: string
  logo: string
  accent: Site['accent']
  eventCopy: string
  revision: number
  members: ClubMember[]
  templates: ClubTemplate[]
  announcements: { id: number; message: string; name: string; created: string }[]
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
