import { useState, useEffect, useRef, lazy, Suspense, type ReactNode } from 'react'
import { CloudDownload, RallyImage } from './CloudFiles'
import { fileReference } from '../shared/site.js'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
  Share2,
  Clock3,
  Trophy,
  UsersRound,
  UserRound,
  Download,
  Flag,
  Check,
} from 'lucide-react'
import {
  useApp,
  date,
  time,
  instant,
  size,
  range,
  categories,
  type Event,
  type Project,
} from './model'
import Art from './Art'
import { EventDetail } from './Student'
const Markdown = lazy(() => import('react-markdown'))
const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value)
function pool(e: Event) {
  const sums = new Map<string, number>()
  e.site.awards.forEach((a) => {
    if (a.amount) sums.set(a.currency, (sums.get(a.currency) || 0) + a.amount)
  })
  return Array.from(sums, ([c, v]) => formatMoney(v, c)).join(' + ')
}
export function Upload({
  label,
  value,
  onChange,
  onFileName,
  file = false,
  slides = false,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  onFileName?: (name: string) => void
  file?: boolean
  slides?: boolean
}) {
  const [error, set] = useState('')
  const allowed = slides
    ? [
        'application/pdf',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      ]
    : ['application/pdf']
  return (
    <div className="stack tight">
      <label>
        {label}
        <input
          type="file"
          accept={
            slides
              ? 'application/pdf,.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation'
              : file
                ? 'application/pdf'
                : 'image/png,image/jpeg,image/webp'
          }
          onChange={(ev) => {
            const f = ev.target.files?.[0]
            ev.target.value = ''
            if (!f) return
            const validType = file
              ? allowed.includes(f.type) ||
                (slides && /\.(pdf|pptx?)$/i.test(f.name))
              : ['image/png', 'image/jpeg', 'image/webp'].includes(f.type)
            if (f.size > 2000000 || !validType)
              return set(
                'Choose a ' +
                  (slides ? 'PDF, PPT or PPTX' : file ? 'PDF' : 'PNG, JPEG or WebP') +
                  ' up to 2 MB.',
              )
            const read = new FileReader()
            read.onload = () => {
              let result = String(read.result)
              if (slides && result.startsWith('data:application/octet-stream;')) {
                const lower = f.name.toLowerCase()
                const mime = lower.endsWith('.pptx')
                  ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
                  : lower.endsWith('.ppt')
                    ? 'application/vnd.ms-powerpoint'
                    : 'application/pdf'
                result = result.replace('data:application/octet-stream;', 'data:' + mime + ';')
              }
              onChange(result)
              onFileName?.(f.name)
              set('')
            }
            read.readAsDataURL(f)
          }}
        />
      </label>
      {error && <small role="alert">{error}</small>}
      {value && (
        <div className="row">
          {file ? <FileLink data={value} /> : <RallyImage className="sample" src={value} alt={label} />}
          <button
            className="link"
            type="button"
            onClick={() => {
              onChange('')
              onFileName?.('')
            }}
          >
            Remove
          </button>
        </div>
      )}
    </div>
  )
}
export function FileLink({ data, name }: { data: string; name?: string }) {
  const object = fileReference.exec(data)?.[1]
  const isPptx = object?.endsWith('.pptx') || data.startsWith(
    'data:application/vnd.openxmlformats-officedocument.presentationml',
  )
  const isPpt = object?.endsWith('.ppt') || data.startsWith('data:application/vnd.ms-powerpoint')
  const fallback = isPptx ? 'submission.pptx' : isPpt ? 'submission.ppt' : 'document.pdf'
  const label = isPptx ? 'Download PPTX' : isPpt ? 'Download PPT' : 'Download PDF'
  if (object) return <CloudDownload object={object} name={name || fallback} label={name ? name + ' (' + label + ')' : label} />
  return (
    <a className="link" download={name || fallback} href={data}>
      <Download /> {name ? `${label} (${name})` : label}
    </a>
  )
}
function Rich({ text }: { text: string }) {
  return (
    <div className="rich">
      <Suspense fallback={<p>Loading content…</p>}>
        <Markdown
          skipHtml
          components={{
            img: () => null,
            h1: 'h3',
            h2: 'h3',
            a: ({ href, children }) =>
              /^https?:\/\//.test(href || '') ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {children}
                </a>
              ) : (
                <span>{children}</span>
              ),
          }}
        >
          {text}
        </Markdown>
      </Suspense>
    </div>
  )
}
function Save({ e }: { e: Event }) {
  const { saved, save } = useApp(),
    active = saved.includes(e.id)
  return (
    <button
      className="icon square"
      aria-label={(active ? 'Unsave ' : 'Save ') + e.title}
      onClick={() => save(e.id)}
      aria-pressed={active}
    >
      <Bookmark fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
function link(e: Event) {
  return '/events/' + e.site.slug
}
function EventLink({ e, children, cls }: { e: Event; children: ReactNode; cls?: string }) {
  const { open } = useApp()
  return (
    <a
      className={cls}
      href={link(e)}
      onClick={(ev) => {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
        ev.preventDefault()
        open(e.id)
      }}
    >
      {children}
    </a>
  )
}
function Cover({ event: e, children }: { event: Event; children?: ReactNode }) {
  return (
    <div className="cover">
      <Art art={e.art} image={e.site.banner} alt={e.site.alt} eager />
      <div className="coverInk">
        <div className="eyebrow">
          <span className="marker" /> {children ? 'Featured event' : e.site.type}
          <i /> {e.club}
        </div>
        <h1 className={e.title.length > 23 ? 'longTitle' : ''}>{e.title}</h1>
        <div className="meta">
          <span>
            <CalendarDays />
            {date(e.day)} · {time(e.start)}
          </span>
          <span>
            <MapPin />
            {e.venue}
          </span>
        </div>
        {children && (
          <EventLink e={e} cls="btn paper">
            View event <ArrowUpRight />
          </EventLink>
        )}
      </div>
      {children}
    </div>
  )
}
function EventCard({
  event: e,
  registered,
  now,
}: {
  event: Event
  registered: boolean
  now: string
}) {
  const prize = pool(e)
  const status = registered
    ? 'Registered'
    : e.taken >= e.capacity
      ? 'Full'
      : e.available
        ? 'Registration open'
        : now < e.site.opens
          ? 'Opens soon'
          : 'Closed'
  const entryIcon = e.maximum === 1 ? <UserRound /> : <UsersRound />
  const endDate = e.endDay && e.endDay !== e.day ? date(e.endDay) + ' · ' : ''
  const location = e.mode === 'In person' ? e.venue : [e.mode, e.venue].filter(Boolean).join(' · ')

  return (
    <article className="eventCard">
      <div className="eventCardArt">
        <Art art={e.art} image={e.site.thumbnail || e.site.banner} />
      </div>
      <div className="eventCardCopy">
        <div className="eyebrow" data-category={e.category}>
          {e.category}
          {e.site.type !== e.category && (
            <>
              <i />
              {e.site.type}
            </>
          )}
        </div>
        <h3>{e.title}</h3>
        <p>{e.club}</p>
      </div>
      <div className="eventCardFacts">
        <span>
          <CalendarDays />
          {date(e.day)}
        </span>
        <span>
          <Clock3 />
          {time(e.start)} – {endDate}
          {time(e.end)}
        </span>
        {location && (
          <span>
            <MapPin />
            {location}
          </span>
        )}
        <span>
          {entryIcon}
          {size(e)}
        </span>
      </div>
      <div className="eventCardActions">
        <span
          className="eventCardStatus"
          data-active={status === 'Registered' || status === 'Registration open'}
        >
          {status}
        </span>
        {prize && (
          <span className="eventCardPrize">
            <Trophy />
            {prize} in prizes
          </span>
        )}
        <EventLink e={e} cls="btn eventCardLink">
          View event <span className="eventCardLinkName"> · {e.title}</span>
          <ArrowUpRight />
        </EventLink>
      </div>
      <Save e={e} />
    </article>
  )
}
export function Discover({ onlySaved }: { onlySaved: boolean }) {
  const { events, saved, roster, now } = useApp()
  const [idx, slide] = useState(0),
    [q, query] = useState(''),
    [cat, category] = useState('All'),
    [show, filters] = useState(false),
    [mode, setMode] = useState(''),
    [available, only] = useState(false),
    [sort, order] = useState('Featured'),
    [format, setFormat] = useState(''),
    [club, setClub] = useState(''),
    [day, setDay] = useState('')
  const all = events.filter((e) =>
    onlySaved ? saved.includes(e.id) : e.status === 'Live' && e.site.visibility !== 'Private',
  )
  const feature = all.filter((e) => e.available).slice(0, 3),
    current = feature[idx % feature.length]
  const hero = !onlySaved && current
  const list = all.filter(
    (e) =>
      (cat === 'All' || cat === e.category) &&
      (!club || e.club === club) &&
      (!day || e.rounds.some((r) => r.begins.slice(0, 10) <= day && r.ends.slice(0, 10) >= day)) &&
      (!mode || mode === e.mode) &&
      (!format || (e.maximum === 1 ? 'Individual' : 'Team') === format) &&
      (!available || (e.available && e.taken < e.capacity && !e.rounds[0].hits.length)) &&
      [e.title, e.club, e.site.tags, e.site.type, e.venue, e.description]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  if (sort === 'Most popular') list.sort((a, b) => b.participants - a.participants)
  else if (sort === 'Closing first') list.sort((a, b) => deadline(a).localeCompare(deadline(b)))
  else if (sort === 'Featured' && hero && !q && cat === 'All')
    list.sort((a, b) => Number(a.id === feature[0].id) - Number(b.id === feature[0].id))
  return (
    <>
      {hero && (
        <Cover event={hero}>
          <div className="pager">
            <b>
              0{(idx % feature.length) + 1} <span>/ 0{feature.length}</span>
            </b>
            <button
              aria-label="Previous featured event"
              onClick={() => slide((idx + feature.length - 1) % feature.length)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next featured event"
              onClick={() => slide((idx + 1) % feature.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </Cover>
      )}
      <section className="eventBrowse" aria-label={onlySaved ? 'Saved events' : 'Explore events'}>
        <div className="browseHead">
          <h2>
            {onlySaved ? 'Saved events' : 'Explore events'}{' '}
            <sup>{list.length.toString().padStart(2, '0')}</sup>
          </h2>
          <div className="searchTools">
            <label className="searchBox">
              <Search />
              <input
                aria-label="Search events and clubs"
                placeholder="Search events, clubs, tags"
                type="search"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
            <button className="btn secondary" aria-expanded={show} onClick={() => filters(!show)}>
              <SlidersHorizontal /> Filters
              {mode || format || available || club || day
                ? ' · ' + [mode, format, available, club, day].filter(Boolean).length
                : ''}
            </button>
          </div>
        </div>
        {show && (
          <div className="box filterPanel">
            <label className="mobileSort">
              Sort by
              <select value={sort} onChange={(ev) => order(ev.target.value)}>
                {['Featured', 'Soonest', 'Closing first', 'Most popular'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label>
              Organizer
              <select value={club} onChange={(ev) => setClub(ev.target.value)}>
                <option value="">All clubs</option>
                {Array.from(new Set(all.map((e) => e.club)))
                  .sort()
                  .map((name) => (
                    <option key={name}>{name}</option>
                  ))}
              </select>
            </label>
            <label>
              Event date
              <input type="date" value={day} onChange={(ev) => setDay(ev.target.value)} />
            </label>
            <label>
              Mode
              <select value={mode} onChange={(ev) => setMode(ev.target.value)}>
                <option value="">All modes</option>
                {['In person', 'Live online', 'Hybrid', 'Asynchronous'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Entry
              <select value={format} onChange={(ev) => setFormat(ev.target.value)}>
                <option value="">All entries</option>
                <option>Individual</option>
                <option>Team</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={available} onChange={(e) => only(e.target.checked)} />
              Open and fits my schedule
            </label>
            <button
              className="link"
              onClick={() => {
                setMode('')
                setFormat('')
                setClub('')
                setDay('')
                only(false)
                category('All')
                query('')
              }}
            >
              Reset filters
            </button>
          </div>
        )}
        <div className="browseTabs">
          <div className="segments">
            {['All', ...categories].map((c) => (
              <button key={c} aria-pressed={cat === c} onClick={() => category(c)}>
                {c === 'All' ? 'All events' : c === 'Workshop' ? 'Workshops' : c}
              </button>
            ))}
          </div>
          <label className="sorter">
            Sort by{' '}
            <select value={sort} onChange={(ev) => order(ev.target.value)}>
              <option>Featured</option>
              <option>Soonest</option>
              <option>Closing first</option>
              <option>Most popular</option>
            </select>
          </label>
        </div>
        <div className="eventCards">
          {list.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              now={now}
              registered={roster.some((r) => r.event === e.id)}
            />
          ))}
        </div>
        {!list.length && (
          <p className="empty">
            {onlySaved && !saved.length
              ? 'Use the bookmark on an event to save it here.'
              : 'No events match these filters.'}
          </p>
        )}
      </section>
    </>
  )
}
const deadline = (e: Event) => e.deadline || e.rounds[0].ends
function remaining(now: string, end: string) {
  const m = Math.max(0, (Date.parse(end + '+05:30') - Date.parse(now + '+05:30')) / 60000)
  return (
    (m >= 1440 ? Math.floor(m / 1440) + 'd ' : '') +
    (m >= 60 ? Math.floor((m % 1440) / 60) + 'h ' : '') +
    (m % 60) +
    'm'
  )
}
function Schedule({ e }: { e: Event }) {
  const cfg = e.site
  return (
    <div className="scheduleSummary">
      {e.rounds.map((s, i) => {
        const instructions = s.primaryRound
          ? cfg.instructions
          : s.instructions || cfg.stages.find((a) => a.name === s.label)?.detail
        return (
          <div key={s.id}>
            <b>
              {s.label}{' '}
              {s.closed ? ' · Ended' : i > 0 && (s.published ? ' · Shortlisted' : ' · If selected')}
            </b>
            <p>{range(s)} IST</p>
            <p>{[s.mode, s.venue].filter(Boolean).join(' · ')}</p>
            {instructions && (
              <details className="roundInstructions">
                <summary>Session instructions</summary>
                <Rich text={instructions} />
              </details>
            )}
            {!!s.hits?.length && !s.published && (
              <small>Possible overlap with {s.hits.map((x) => x.title).join(', ')}</small>
            )}
          </div>
        )
      })}
    </div>
  )
}
function FAQs({ e }: { e: Event }) {
  return (
    <>
      {e.site.faqs.map((f, i) => (
        <details key={i} className="overviewFaq">
          <summary>{f.name}</summary>
          <Rich text={f.detail} />
        </details>
      ))}
    </>
  )
}
function Resources({ e }: { e: Event }) {
  const hasContent = e.site.resourceGuide || e.site.resources.length
  return (
    <>
      {!hasContent && <p>No resources have been added yet.</p>}
      {e.site.resourceGuide && <Rich text={e.site.resourceGuide} />}
      <ResourceLinks resources={[...e.site.resources].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))} />
    </>
  )
}
function ResourceLinks({ resources }: { resources: Event['site']['resources'] }) {
  return resources.length ? (
        <ul className="resourceLinks">
          {resources.map((r, i) => (
            <li key={i}>
              {r.link ? (
                <a href={r.link} target="_blank" rel="noreferrer">
                  {r.name}
                </a>
              ) : (
                <span>{r.name}</span>
              )}
              {r.file && (
                <>
                  {' '}
                  · <FileLink data={r.file} />
                </>
              )}
            </li>
          ))}
        </ul>
  ) : null
}
function Overview({ e, prizePool }: { e: Event; prizePool: string }) {
  const s = e.site
  const pinned = s.resources.filter((resource) => resource.pinned)
  return (
    <>
      <section>
        <h2>About the event</h2>
        <Rich text={e.description} />
        {s.aboutImage && (
          <RallyImage
            src={s.aboutImage}
            alt={s.aboutAlt}
            style={{ width: '100%', maxHeight: 460, objectFit: 'contain' }}
          />
        )}
        {s.tags && (
          <div className="tagList">
            {s.tags
              .split(',')
              .filter((x) => x.trim())
              .map((tag, i) => (
                <span key={i}>{tag.trim()}</span>
              ))}
          </div>
        )}
      </section>
      {!!pinned.length && <section><h2>Pinned resources</h2><ResourceLinks resources={pinned} /></section>}
      <section>
        <h2>Eligibility</h2>
        <Rich text={s.eligibility} />
      </section>
      {!!s.themes.length && (
        <section>
          <h2>Challenges</h2>
          {s.themes.map((t, i) => (
            <div key={i}>
              <h3>{t.name}</h3>
              <Rich text={t.detail} />
              {t.link && (
                <a className="link" href={t.link}>
                  Problem statement <ArrowUpRight />
                </a>
              )}
            </div>
          ))}
        </section>
      )}
      {(s.awards.length > 0 || s.certificates !== 'Off') && (
        <section>
          <h2>{prizePool ? `${prizePool} in prizes` : 'Rewards'}</h2>
          {s.awards.map((a, i) => (
            <div key={i}>
              <div className="row apart">
                <strong>{a.name}</strong>
                {a.amount > 0 && <strong>{formatMoney(a.amount, a.currency)}</strong>}
              </div>
              {a.detail && <p>{a.detail}</p>}
            </div>
          ))}
          {s.certificates !== 'Off' && (
            <div>
              <strong>Participation certificate</strong>
              <p>
                {s.certificates === 'Verified arrival'
                  ? 'Available to participants with a verified check-in after their session ends.'
                  : 'Available to participants who submit a project, after the submission deadline.'}
              </p>
            </div>
          )}
        </section>
      )}
      {(['experts', 'sponsors'] as const).map((key) =>
        s[key].length ? (
          <section key={key}>
            <h2>
              {key === 'experts'
                ? 'Mentors & guests'
                : 'Sponsors & partners'}
            </h2>
            {s[key].map((a, i) => (
              <div key={i} className="row">
                {a.image && <RallyImage className="portrait" src={a.image} alt="" />}
                <div>
                  {a.link ? <a href={a.link}>{a.name} ↗</a> : <b>{a.name}</b>}
                  <p>{a.detail}</p>
                </div>
              </div>
            ))}
          </section>
        ) : null,
      )}
      {!!s.faqs.length && (
        <section>
          <h2>FAQs</h2>
          <FAQs e={e} />
        </section>
      )}
      <section>
        <h2>Contact</h2>
        <div>
          <strong>{s.contactName || e.club}</strong>
          <p>
            <a href={'mailto:' + e.contact}>{e.contact}</a> {s.phone}
          </p>
          {s.community && <a href={s.community}>Join the community ↗</a>}
        </div>
      </section>
    </>
  )
}
function Application({ e }: { e: Event }) {
  const [answers, set] = useState(e.site.questions.map(() => '')),
    { busy, send } = useApp()
  if (e.application)
    return (
      <p className="notice">
        Application {e.application.toLowerCase()}.{' '}
        {e.application === 'Pending' ? 'The organizer will review it before you can register.' : ''}
      </p>
    )
  return (
    <form
      className="stack"
      onSubmit={(ev) => {
        ev.preventDefault()
        send(
          'apply',
          { event: e.id, answers },
          e.site.review
            ? 'Application submitted'
            : 'Details saved. Choose your registration below.',
        )
      }}
    >
      <Rich text={e.site.eligibility} />
      {e.site.questions.map((q, i) => {
        const update = (v: string) => set((old) => old.map((a, j) => (i === j ? v : a)))
        const label = q.name + (q.required ? ' *' : '')
        return q.kind === 'PDF' ? (
          <Upload key={i} file label={label} value={answers[i]} onChange={update} />
        ) : (
          <label key={i}>
            {label}
            {q.kind === 'Choice' ? (
              <select
                required={q.required}
                value={answers[i]}
                onChange={(ev) => update(ev.target.value)}
              >
                <option value="">Choose an option</option>
                {q.options.split(',').map((opt, j) => (
                  <option key={j}>{opt.trim()}</option>
                ))}
              </select>
            ) : (
              <input
                type={q.kind === 'URL' ? 'url' : 'text'}
                maxLength={q.kind === 'URL' ? 1600 : 180}
                required={q.required}
                value={answers[i]}
                onChange={(ev) => update(ev.target.value)}
              />
            )}
          </label>
        )
      })}
      <label className="check">
        <input type="checkbox" required />I meet the eligibility requirements.
      </label>
      <button className="btn" disabled={busy}>
        {e.site.review ? 'Request approval' : 'Continue to registration'}
        <ArrowRight />
      </button>
    </form>
  )
}
export function ProjectBody({ p }: { p: Project }) {
  return (
    <>
      <h3>{p.title}</h3>
      <Rich text={p.summary} />
      {p.repo && (
        <a className="link" href={p.repo} target="_blank" rel="noreferrer">
          Repository ↗
        </a>
      )}
      {p.video && (
        <a className="link" href={p.video} target="_blank" rel="noreferrer">
          Demo video ↗
        </a>
      )}
      {p.file && <FileLink data={p.file} name={p.fileName} />}
    </>
  )
}
function SubmitRound({ e, round }: { e: Event; round: number }) {
  const { send, busy, now } = useApp(),
    s = e.site,
    p = e.projects.find((x) => x.round === round)
  const [file, attach] = useState(p?.file || '')
  const [fileName, setFileName] = useState(p?.fileName || '')
  const [revision, setRevision] = useState(p?.revision ?? 0)
  const changed = (p?.revision ?? 0) !== revision
  const can =
    now >= s.submitFrom &&
    now < s.submitBy &&
    !e.released &&
    !e.galleryReleased &&
    !p?.locked &&
    ['Live', 'Ended'].includes(e.status)
  return (
    <section>
      <h3>{e.rounds.find((x) => x.id === round)?.label}</h3>
      {!can ? (
        p ? (
          <ProjectBody p={p} />
        ) : (
          <p>
            No project submitted for this round.{' '}
            {now < s.submitFrom ? 'Opens ' + instant(s.submitFrom) : 'Submissions closed.'}
          </p>
        )
      ) : (
        <form
          className="stack"
          onSubmit={async (ev) => {
            ev.preventDefault()
            if (
              await send(
                'submit',
                {
                  event: e.id,
                  round,
                  revision,
                  ...Object.fromEntries(new FormData(ev.currentTarget)),
                  file,
                  fileName,
                },
                'Project submitted',
              )
            )
              setRevision(revision + 1)
          }}
        >
          {changed && p && (
            <div className="notice warn stack" role="alert">
              <p>
                A newer submission is available. Compare it with your edits below before updating.
              </p>
              <ProjectBody p={p} />
              <button type="button" className="link" onClick={() => setRevision(p.revision)}>
                I reviewed this version. Keep my edits
              </button>
            </div>
          )}
          {p && <b>Submitted · You can update your entry</b>}
          <label>
            Project name
            <input required name="title" maxLength={180} defaultValue={p?.title} />
          </label>
          <label>
            Project description
            <textarea required name="summary" defaultValue={p?.summary} />
          </label>
          <label>
            Repository URL {s.requireRepo ? '*' : '(optional)'}
            <input type="url" name="repo" required={s.requireRepo} defaultValue={p?.repo} />
          </label>
          <label>
            Demo video URL {s.requireVideo ? '*' : '(optional)'}
            <input type="url" name="video" required={s.requireVideo} defaultValue={p?.video} />
          </label>
          <Upload
            file
            slides
            label={'Project file (PDF, PPT or PPTX)' + (s.requireFile ? ' *' : ' (optional)')}
            value={file}
            onChange={attach}
            onFileName={setFileName}
          />
          <button className="btn" disabled={busy || changed}>
            {p ? 'Update project' : 'Submit project'}
          </button>
        </form>
      )}
    </section>
  )
}
export function Discussion({ e, moderate = false }: { e: Event; moderate?: boolean }) {
  const { send, busy } = useApp(),
    [reply, set] = useState(0)
  const form = (
    <form
      className="stack"
      onSubmit={async (ev) => {
        ev.preventDefault()
        const f = ev.currentTarget
        if (
          await send(
            'post',
            { event: e.id, message: new FormData(f).get('message'), parent: reply || undefined },
            'Published',
          )
        ) {
          f.reset()
          set(0)
        }
      }}
    >
      <label>
        {reply ? 'Your reply' : 'Start a discussion'}
        <textarea required name="message" />
      </label>
      <button className="btn" disabled={busy}>
        Post {reply ? 'reply' : 'message'}
      </button>
    </form>
  )
  const items = e.posts.filter((p) => p.kind === 'Discussion')
  return (
    <>
      {!reply && e.status === 'Live' && form}
      {items
        .filter((p) => !p.parent)
        .map((p) => (
          <div key={p.id} className="stack box">
            {[p, ...items.filter((x) => x.parent === p.id).reverse()].map((x) => (
              <div className={x.parent ? 'notice' : ''} key={x.id}>
                <b>{x.name}</b> <small>{instant(x.created)}</small>
                <p>{x.message}</p>
                {moderate && (
                  <button
                    className="link"
                    onClick={() => send('moderate', { event: e.id, post: x.id }, 'Removed')}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            {e.status === 'Live' && (
              <button className="link" onClick={() => set(reply === p.id ? 0 : p.id)}>
                {reply === p.id ? 'Cancel reply' : 'Reply'}
              </button>
            )}
            {reply === p.id && form}
          </div>
        ))}
    </>
  )
}

export function Microsite({ event: e, preview = false, editPanels }: {
  event: Event; preview?: boolean
  editPanels?: { cover: ReactNode; overview: ReactNode; rules: ReactNode }
}) {
  const { now, roster, navigate } = useApp(),
    s = e.site
  const row = preview ? undefined : roster.find((x) => x.event === e.id)
  const [current, select] = useState(location.hash.slice(1).replaceAll('-', ' ')),
    [copied, copy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const change = () => select(location.hash.slice(1).replaceAll('-', ' '))
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const tabs = ['Overview', 'Rules']
  if (s.participants) tabs.push('Participants')
  if (row?.ready && row.duty === 'Participant' && s.submissions) tabs.push('My submissions')
  tabs.push('Resources')
  if (e.gallery.length) tabs.push('Project gallery')
  const updates = e.posts.filter((x) => x.kind === 'Update')
  if (s.updates && updates.length) tabs.push('Updates')
  const tab =
    tabs.includes(current) || (!preview && current === 'Registration') ? current : 'Overview'
  function go(t: string) {
    select(t)
    if (!preview) history.pushState(null, '', location.pathname + location.search + '#' + t.replaceAll(' ', '-'))
    requestAnimationFrame(() => ref.current?.scrollIntoView({ block: 'start' }))
  }
  const conflict = !!e.rounds[0]?.hits.length,
    needs = (s.review || s.questions.length > 0) && e.application !== 'Approved'
  const status =
    !preview && ['Cancelled', 'Archived', 'Ended'].includes(e.status)
      ? e.status
      : e.application === 'Rejected'
        ? 'Application declined'
        : row
          ? 'Registered'
          : now < s.opens
            ? 'Opens soon'
            : !e.available
              ? 'Registration closed'
              : e.taken >= e.capacity
                ? 'Full'
                : conflict
                  ? 'Schedule conflict'
                  : e.application === 'Pending'
                    ? 'Awaiting review'
                    : 'Registration open'
  const action =
    !row && needs && s.review && !e.application && !conflict
      ? 'Apply to register'
      : row
        ? 'My registration'
        : conflict
          ? 'View conflict'
          : needs && s.review
            ? 'View application'
            : e.maximum === 1
              ? 'Register'
              : 'Register / join team'
  const total = pool(e)
  const canSubmit =
    tabs.includes('My submissions') &&
    now >= s.submitFrom &&
    now < s.submitBy &&
    !e.released &&
    !e.galleryReleased &&
    ['Live', 'Ended'].includes(e.status) &&
    !!row?.places.some((p) => p.status === 'Confirmed')
  const info = [
    ['Prize pool', total],
    [
      'Rewards',
      s.awards
        .filter((a) => !a.amount)
        .map((a) => a.name)
        .join(', '),
    ],
    ['Mode', e.mode],
    ['Venue', ['In person', 'Hybrid'].includes(e.mode) ? e.venue : ''],
    ['Participants', e.participants + ' registered'],
    ['Team size', size(e)],
    ['Entry fee', 'Free'],
    ['Access', s.visibility],
  ]
  return (
    <div className={'site tone' + s.accent}>
      {!preview && (
        <div className="trail">
          <button onClick={() => navigate('Discover')}>
            <ArrowLeft /> All events
          </button>
          <div className="row">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.origin + link(e))
                  copy(true)
                  setTimeout(() => copy(false), 2400)
                } catch {
                  window.prompt('Event link', location.origin + link(e))
                }
              }}
            >
              {copied ? <Check /> : <Share2 />}
              {copied ? 'Link copied' : 'Share'}
            </button>
            <Save e={e} />
          </div>
        </div>
      )}
      <Cover event={e} />
      {editPanels && <details className="sheet panel"><summary>Edit title and banner</summary>{editPanels.cover}</details>}
      <div className="eventTabs" ref={ref}>
        {tabs.map((t) => (
          <button key={t} onClick={() => go(t)} aria-current={tab === t ? 'page' : undefined}>
            {t}
          </button>
        ))}
      </div>
      <div className={tab === 'Overview' ? 'siteColumns' : 'siteSingle'}>
        <article className="reading">
          {tab === 'Overview' ? (
            <>
              <div>
                <div className="eyebrow">
                  {e.category} <i />
                  {s.type}
                </div>
                <h2 className="eventHeading">{s.tagline || e.title}</h2>
              </div>
              {editPanels && <details className="sheet panel"><summary>Edit summary and description</summary>{editPanels.overview}</details>}
              <Overview e={e} prizePool={total} />
            </>
          ) : (
            <>
              <div>
                <button className="link" onClick={() => go('Overview')}>
                  <ChevronLeft />
                  {e.title}
                </button>
                <h2>{tab === 'Registration' && row ? 'My registration' : tab}</h2>
              </div>
              {tab === 'Rules' && (
                <>
                  {editPanels && <details className="sheet panel"><summary>Edit rules</summary>{editPanels.rules}</details>}
                  <Rich text={e.rules} />
                  <h3>Eligibility</h3>
                  <Rich text={s.eligibility} />
                </>
              )}
              {tab === 'Participants' && (
                <>
                  <p>
                    {e.participants} participants registered. Only public team names are listed.
                  </p>
                  {e.directory.map((t, i) => (
                    <div className="row apart box" key={i}>
                      <b>{t.name}</b>
                      <span>
                        {t.size} / {e.maximum}
                      </span>
                    </div>
                  ))}
                </>
              )}
              {tab === 'Resources' && <Resources e={e} />}
              {tab === 'Updates' &&
                updates.map((x) => (
                  <div key={x.id} className="box">
                    <small>
                      {instant(x.created)} · {x.name}
                    </small>
                    <p>{x.message}</p>
                  </div>
                ))}
              {tab === 'My submissions' && (
                <>
                  <Rich text={s.brief} />
                  {row?.team && (
                    <p>
                      Your team shares one submission per round. If a teammate submits changes, you
                      can compare versions before updating.
                    </p>
                  )}
                  {row?.places
                    .filter((p) => p.status === 'Confirmed')
                    .map((p) => (
                      <SubmitRound key={p.id} e={e} round={p.round} />
                    ))}
                </>
              )}
              {tab === 'Project gallery' &&
                e.gallery.map((p, i) => (
                  <section key={i}>
                    <h3>{p.title}</h3>
                    <Rich text={p.summary} />
                  </section>
                ))}
              {tab === 'Registration' &&
                (needs && !row && !conflict && e.available ? (
                  <Application e={e} />
                ) : (
                  <EventDetail event={e} close={() => go('Overview')} />
                ))}
            </>
          )}
        </article>
        {tab === 'Overview' && (
          <aside className="factsheet">
            <div className="factTop">
              <div className="eyebrow">
                <span className="marker" />
                {status}
              </div>
              {now < s.opens && (
                <div>
                  <small>Registration opens</small>
                  <strong>{instant(s.opens)} IST</strong>
                </div>
              )}
              <div>
                <small>Registration deadline</small>
                <strong>{instant(deadline(e))} IST</strong>
                {e.available && <p>{remaining(now, deadline(e))} left</p>}
              </div>
              {s.submissions && s.submitBy && (
                <div>
                  <small>Submission deadline</small>
                  <strong>{instant(s.submitBy)} IST</strong>
                </div>
              )}
              <button
                className="btn registration-action"
                disabled={preview || (!row && (!e.available || e.taken >= e.capacity))}
                onClick={() => go('Registration')}
              >
                {!row && (!e.available || e.taken >= e.capacity) ? status : action} <ArrowRight />
              </button>
              {canSubmit && (
                <button className="btn secondary" onClick={() => go('My submissions')}>
                  Submit project <ArrowRight />
                </button>
              )}
              {preview && <small>Preview only · Actions disabled</small>}
            </div>
            <div className="factSchedule">
              <h2>Event schedule</h2>
              <Schedule e={e} />
            </div>
            <dl className="factGrid">
              {info
                .filter((a) => a[1])
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            <div className="organizerMark">
              {s.logo ? <RallyImage src={s.logo} alt="" /> : <Flag />}
              <div>
                <small>Organized by</small>
                <strong>{e.club}</strong>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
