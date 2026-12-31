// All names, classes, bodies, and events are fictional demo fixtures.
import { randomBytes } from 'node:crypto'
export function seed({ run }) {
  run("INSERT INTO config VALUES('2027-01-08T16:20',?)", randomBytes(32).toString('hex'))
  for (const p of [
    ['gate', 'Asha Bose', 'Verifier', 'Astronomy Club'],
    ['math', 'Dr. S. Iyer', 'Instructor', null],
    ['anika', 'Anika Rao', 'Student', null],
    ['dev', 'Dev Nair', 'Student', null],
    ['isha', 'Isha Patel', 'Student', null],
    ['arjun', 'Arjun Sen', 'Student', null],
    ['zoe', 'Zoe Roy', 'Student', null],
    ['lia', 'Lia Dey', 'Student', null],
    ['club', 'Mira Das', 'Organizer', 'Astronomy Club'],
    ['office', 'Ravi Shah', 'Reviewer', null],
    ['faculty', 'Dr. A. Mehta', 'Instructor', null],
  ])
    run('INSERT INTO people VALUES(?,?,?,?)', ...p)
  const events = [
    [
      'Cosmic Quest',
      'Astronomy Club',
      'Technical',
      'cosmos',
      'Observatory Lawn',
      8,
      '16:00',
      '20:30',
      48,
      2,
      4,
      'Team up for a twilight scavenger hunt. Solve star charts, race through telescope stations and find the hidden constellation before the sky goes dark.',
      'Bring a phone with a compass and wear comfortable shoes. Telescopes and sky charts are provided.',
    ],
    [
      'Sonic Bloom',
      'Music Club',
      'Cultural',
      'sonic',
      'Open Air Theatre',
      8,
      '18:00',
      '21:00',
      240,
      1,
      1,
      'Catch six student bands playing original sets under the open sky. The night closes with a collaborative jam.',
      'Gates open 30 minutes early. Bring your campus ID.',
    ],
    [
      'Build Sprint',
      'Coding Club',
      'Technical',
      'build',
      'Innovation Hub',
      9,
      '10:00',
      '18:00',
      72,
      2,
      3,
      'Prototype a useful campus tool in eight hours. Mentors will host short debugging sessions throughout the day.',
      'Bring one laptop per team and start with an empty repository.',
    ],
    [
      'Full Court',
      'Basketball Club',
      'Sports',
      'court',
      'Outdoor Courts',
      9,
      '15:00',
      '19:00',
      36,
      3,
      3,
      'A fast-paced 3 on 3 basketball tournament. Each team plays two group games before the knockouts.',
      'Wear court shoes. Bibs are supplied at check-in.',
    ],
    [
      'After Light',
      'Photography Club',
      'Workshop',
      'light',
      'Library Steps',
      10,
      '16:30',
      '18:30',
      24,
      1,
      1,
      'Explore long exposure and golden hour portraiture on a guided walk around campus.',
      'Phones and cameras welcome.',
    ],
    [
      'Orbit Lab',
      'Astronomy Club',
      'Workshop',
      'orbit',
      'LH 204',
      11,
      '14:00',
      '16:00',
      30,
      1,
      1,
      'Build a miniature orrery and learn what makes a stable orbit. No prior experience required.',
      'Kits included.',
    ],
    [
      'Ink & Imprint',
      'Design Club',
      'Cultural',
      'ink',
      'Design Studio',
      12,
      '13:00',
      '17:30',
      40,
      1,
      1,
      'Carve a block, mix your own colours and print a poster to take home.',
      'Aprons recommended.',
    ],
  ]
  for (const [
    title,
    club,
    category,
    art,
    venue,
    d,
    start,
    end,
    capacity,
    min,
    max,
    description,
    rules,
  ] of events) {
    run(
      `INSERT INTO events(owner,club,title,category,art,venue,day,start,end,capacity,minimum,maximum,description,rules,contact,status)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Live')`,
      club === 'Astronomy Club' ? 'club' : null,
      club,
      title,
      category,
      art,
      venue,
      '2027-01-' + String(d).padStart(2, '0'),
      start,
      end,
      capacity,
      min,
      max,
      description,
      rules,
      club.split(' ')[0].toLowerCase() + '@example.org',
    )
  }
  run(
    `INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound,published) SELECT id,'Main session',venue,day||'T'||start,day||'T'||end,mode,1,1 FROM events`,
  )
  run(
    "INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound) VALUES(1,'Sky map final','Observatory Lawn','2027-01-09T11:00','2027-01-09T13:00','In person',0)",
  )
  for (const [course, kind, day, start, end, instructor, people] of [
    ['MA 105 · Calculus', 'Lecture', '08', '10:00', '10:55', 'faculty', ['anika', 'isha']],
    ['CS 203 · Algorithms', 'Lab', '08', '15:00', '17:00', 'faculty', ['anika', 'dev', 'isha']],
    ['MA 201 · Probability', 'Quiz', '08', '17:15', '17:45', 'math', ['anika', 'arjun']],
    ['CS 305 · Networks', 'Tutorial', '08', '18:00', '18:55', 'faculty', ['anika', 'zoe']],
    ['CS 203 · Algorithms', 'Lab', '09', '11:00', '11:55', 'faculty', ['anika', 'dev']],
    ['EE 202 · Circuits', 'Tutorial', '09', '09:00', '10:00', 'faculty', ['anika', 'lia']],
    ['MA 201 · Probability', 'Lecture', '11', '14:30', '15:45', 'math', ['anika']],
  ]) {
    const meeting = run(
      "INSERT INTO meetings(course,section,kind,day,start,end,instructor,segment) VALUES(?,'B',?,?,?,?,?,'1–2')",
      course,
      kind,
      '2027-01-' + day,
      start,
      end,
      instructor,
    )
    for (const student of people) run('INSERT INTO enrollments VALUES(?,?)', meeting, student)
  }
  run("INSERT INTO teams VALUES(1,1,'Stargazers','Looking for a puzzle solver','SKY672',1,'dev')")
  run(
    "INSERT INTO teams VALUES(2,1,'Red Giants','Join us for the telescope round','RED186',1,'arjun')",
  )
  run("INSERT INTO teams VALUES(3,3,'Pixel Pushers','Need a UI designer','PXL143',1,'dev')")
  for (const [event, student, team, duty, start, end] of [
    [1, 'dev', 1, 'Participant', '16:00', '20:30'],
    [1, 'arjun', 2, 'Participant', '16:00', '20:30'],
    [1, 'zoe', 2, 'Participant', '16:00', '20:30'],
    [1, 'isha', null, 'Volunteer', '15:30', '18:30'],
    [3, 'dev', 3, 'Participant', '10:00', '18:00'],
  ])
    run(
      'INSERT INTO roster(event,student,team,duty,start,end) VALUES(?,?,?,?,?,?)',
      event,
      student,
      team,
      duty,
      start,
      end,
    )
  run(`INSERT INTO places(registration,round,begins,ends)
    SELECT r.id,s.id,e.day||'T'||r.start,e.day||'T'||r.end FROM roster r JOIN events e ON e.id=r.event JOIN rounds s ON s.event=r.event WHERE s.primaryRound=1`)
  run(
    "INSERT INTO scans(place,arrival,verifier,method) VALUES((SELECT p.id FROM places p JOIN roster r ON r.id=p.registration WHERE r.student='isha'),'2027-01-08T15:42','gate','Staffed desk')",
  )
  run("INSERT INTO matches VALUES(1,2,'2027-01-08T15:42','2027-01-08T17:00',1,NULL)")
  run(
    "INSERT INTO notices(recipient,event,message) VALUES('anika',1,'Team sign-ups are open. Join a team or start one with friends.')",
  )
}
