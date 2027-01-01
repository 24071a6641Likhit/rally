import { useEffect, useState } from 'react'
import { useApp, roll, range, instant, type Event, type Team, type State } from './model'
import { Block, Badge } from './Workflow'

type Invite = State['invites'][number]
type Student = { id: string; name: string }

type RosterRow = Student & { invite?: Invite }

function TeamMember({ member }: { member: RosterRow }) {
  const requested = !!member.invite
  // The student key stays mounted when the invitation becomes a membership.
  const [wasRequested, setWasRequested] = useState(requested)
  useEffect(() => {
    if (requested) {
      setWasRequested(true)
      return
    }
    if (!wasRequested) return
    const timer = setTimeout(() => setWasRequested(false), 4000)
    return () => clearTimeout(timer)
  }, [requested, wasRequested])
  return (
    <div className="row apart wraprow teamMember">
      <div className="row wraprow">
        <b>{member.name}</b>
        <small>{roll(member.id)}</small>
        {requested ? <Badge text="Requested" /> : wasRequested && <Badge text="Joined" />}
      </div>
      {member.invite && <Cancel invite={member.invite} />}
    </div>
  )
}

export function TeamRoster({ team }: { team: Team }) {
  const { invites } = useApp()
  const rows: RosterRow[] = [
    ...(team.memberList ?? []),
    ...invites
      .filter((i) => i.team === team.id)
      .map((invite) => ({ id: invite.student, name: invite.studentName, invite })),
  ]
  return (
    <div aria-live="polite" aria-label="Team roster" role="group">
      {rows.map((member) => (
        <TeamMember key={member.id} member={member} />
      ))}
    </div>
  )
}

export function InviteSearch({ team, event }: { team: number; event: Event }) {
  const { slot, send, busy, invites, navigate, simulated, inAppOnly, profile } = useApp()
  const [query, edit] = useState('')
  const [results, set] = useState<Student[]>([])
  const [status, report] = useState('')
  const pending = invites.filter((i) => i.team === team)
  const term = query.trim()
  useEffect(() => {
    if (!term) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          '/api/teams/' + team + '/candidates?q=' + encodeURIComponent(term),
          {
            headers: { 'x-rally-tab': slot },
            signal: controller.signal,
          },
        )
        const body = await response.json()
        if (controller.signal.aborted) return
        if (!response.ok) {
          report(body.error)
          return
        }
        set(body)
        report(
          body.length === 12
            ? 'Showing 12 matches. Try an exact Rally ID to narrow the list.'
            : body.length
              ? ''
              : 'No eligible students found. Check the name or ID, event access, roster and pending invitations.',
        )
      } catch {
        if (!controller.signal.aborted)
          report('Search unavailable. Check your connection and try again.')
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [term, slot, team])
  return (
    <div className="stack divider">
      <label>
        Invite a student
        <input
          type="search"
          placeholder="Search by student name or Rally ID"
          maxLength={100}
          value={query}
          onChange={(ev) => {
            const value = ev.target.value
            edit(value)
            if (term !== value.trim()) {
              set([])
              report(value.trim() ? 'Searching…' : '')
            }
          }}
        />
      </label>
      <small>
        {inAppOnly ? 'Search student accounts by name or Rally ID.' : simulated
          ? 'Search registered students and local sample accounts.'
          : 'Search students by name or Rally ID.'}{' '}
        Students must have access to this event. Those already registered for it or invited to this
        team are excluded.
      </small>
      <div role="status" hidden={!status}>
        {status}
      </div>
      {results
        .filter((p) => !pending.some((i) => i.student === p.id))
        .map((p) => (
          <div className="row apart wraprow" key={p.id}>
            <div>
              <b>{p.name}</b>
              <br />
              <small>Rally {roll(p.id)}</small>
            </div>
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                if (
                  await send('invite', { team, event: event.id, student: p.id }, 'Invitation sent')
                ) {
                  edit('')
                  set([])
                  report('')
                }
              }}
            >
              Invite
            </button>
          </div>
        ))}
      {!inAppOnly && !profile.verifiedAt && !simulated && <small>Email invitations require a verified sender account. You can still invite students in Rally.</small>}
      {!inAppOnly && (profile.verifiedAt != null || simulated) && <details className="box">
        <summary>Invite by email</summary>
        <form className="stack" onSubmit={async (submit) => {
          submit.preventDefault()
          const form = submit.currentTarget
          const email = new FormData(form).get('email')
          if (await send('inviteEmail', { event: event.id, team, email })) form.reset()
        }}>
          <label>Classmate’s email<input name="email" type="email" maxLength={254} required /></label>
          <small>{event.site.visibility === 'Public'
            ? 'They can sign in or create an account using the invited address.'
            : 'For this restricted event, their Rally account needs event access first.'}</small>
          <button className="btn secondary" disabled={busy}>Queue invitation email</button>
        </form>
      </details>}
      <button className="link" onClick={() => navigate('Requests')}>
        Manage requests →
      </button>
    </div>
  )
}

function Cancel({ invite: i }: { invite: Invite }) {
  const { busy, send } = useApp()
  return (
    <button
      className="link"
      disabled={busy}
      onClick={() =>
        send(
          'cancelInvite',
          { event: i.event, team: i.team, requestId: i.requestId },
          'Invitation withdrawn',
        )
      }
    >
      Withdraw invite
    </button>
  )
}

export function Invitation({
  invite: i,
  event: e,
  registration = false,
}: {
  invite: Invite
  event: Event
  registration?: boolean
}) {
  const { actor, send, busy, open } = useApp()
  const received = i.student === actor.id
  const slot = e.rounds[0]
  const needs = (e.site.review || e.site.questions.length > 0) && e.application !== 'Approved'
  const full = e.taken >= e.capacity
  const details = { event: e.id, team: i.team, requestId: i.requestId }
  return (
    <article className="box stack">
      <div className="row apart wraprow">
        <h3>{i.name}</h3>
        <Badge text={received ? 'Pending' : 'Requested'} />
      </div>
      <div>
        <b>{e.title}</b>
        <p>
          {received
            ? 'Invited by ' + i.captainName
            : 'Sent to ' + i.studentName + ' · ' + roll(i.student)}
        </p>
        <p>
          {range(slot)} · {e.venue}
        </p>
        <small>Registration closes {instant(e.deadline || slot.ends)} IST</small>
      </div>
      {received && !registration && slot.hits.length > 0 && <Block slot={slot} />}
      {full && <p>All event places are taken.</p>}
      {received && needs && (
        <p>
          {e.application === 'Pending'
            ? 'Waiting for organizer approval.'
            : e.application === 'Rejected'
              ? 'Your application was declined.'
              : 'Complete the event application before joining.'}
        </p>
      )}
      <div className="row wraprow">
        {received ? (
          <>
            {needs ? (
              !e.application &&
              !full &&
              !slot.hits.length && (
                <button className="btn" onClick={() => open(e.id, true)}>
                  Complete application
                </button>
              )
            ) : (
              <button
                className="btn"
                disabled={busy || full || !!slot.hits.length}
                onClick={async () => {
                  if (
                    (await send('join', { ...details, mode: 'invite' }, 'Joined ' + i.name)) &&
                    !registration
                  )
                    open(e.id, true)
                }}
              >
                Accept invite
              </button>
            )}
            <button
              className="link"
              disabled={busy}
              onClick={() => send('decline', details, 'Invitation declined')}
            >
              Decline
            </button>
          </>
        ) : (
          <Cancel invite={i} />
        )}
        {!registration && (
          <button className="link" onClick={() => open(e.id, !received)}>
            {received ? 'View event' : 'Manage team'}
          </button>
        )}
      </div>
    </article>
  )
}

export function Requests() {
  const { actor, invites, events, emailInvites, busy, send, profile } = useApp()
  const [emailToken, token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('invite'))
  return (
    <div className="stack">
      {emailToken && <section className="box stack">
        <h3>Invitation from email</h3>
        <p>Signed in as {profile.email}. Open the invitation using the verified address it was sent to.</p>
        <button className="btn" disabled={busy} onClick={async () => {
          if (await send('claimEmailInvite', { token: emailToken }, 'Invitation ready to review below.')) {
            const url = new URL(location.href)
            url.hash = ''
            history.replaceState(history.state, '', url)
            token(null)
          }
        }}>Open team invitation</button>
      </section>}
      <p>
        Accepting an invite registers you for the event. Pending invitations do not reserve a place.
      </p>
      {[true, false].map((received) => {
        const items = invites.filter((i) => (i.student === actor.id) === received)
        return (
          <section key={String(received)} className="stack">
            <h3>
              {received ? 'Received' : 'Sent'} · {items.length}
            </h3>
            {!items.length && (
              <p className="box">
                {received ? 'No incoming team invitations.' : 'No invitations awaiting a reply.'}
              </p>
            )}
            {items.map((i) => (
              <Invitation
                key={i.requestId}
                invite={i}
                event={events.find((e) => e.id === i.event)!}
              />
            ))}
          </section>
        )
      })}
      {!!emailInvites.length && <section className="stack">
        <h3>Sent by email</h3>
        {emailInvites.map((invite) => <article className="box stack" key={invite.id}>
          <strong>{invite.name}</strong>
          <span>{invite.email ?? 'Sent by a previous captain'}</span>
          <small>{invite.mailStatus} · Expires {instant(invite.expires)} IST</small>
          <button className="link" disabled={busy} onClick={() =>
            void send('withdrawEmailInvite', { invitation: invite.id })}>Withdraw email invitation</button>
        </article>)}
      </section>}
    </div>
  )
}
