import { DatabaseSync } from 'node:sqlite'
import { seed } from './seed.mjs'

export function openStore(file = ':memory:') {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, club TEXT
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY, owner TEXT REFERENCES people, club TEXT NOT NULL,
      title TEXT, category TEXT, art TEXT, venue TEXT, day TEXT, start TEXT, end TEXT,
      capacity INTEGER CHECK(capacity>0), minimum INTEGER, maximum INTEGER,
      description TEXT, rules TEXT, contact TEXT, status TEXT, reason TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY, event INTEGER REFERENCES events,
      name TEXT COLLATE NOCASE, need TEXT, code TEXT UNIQUE, public INTEGER, captain TEXT REFERENCES people,
      UNIQUE(event,name), UNIQUE(event,id)
    );
    CREATE TABLE IF NOT EXISTS roster (
      id INTEGER PRIMARY KEY, event INTEGER REFERENCES events, student TEXT REFERENCES people,
      team INTEGER, duty TEXT, start TEXT, end TEXT, present TEXT DEFAULT 'Unverified',
      delegated INTEGER DEFAULT 0, UNIQUE(event,student),
      FOREIGN KEY(event,team) REFERENCES teams(event,id)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY, student TEXT REFERENCES people, course TEXT, kind TEXT,
      day TEXT, start TEXT, end TEXT, instructor TEXT REFERENCES people,
      UNIQUE(student,course,day,start)
    );
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY, registration INTEGER REFERENCES roster, session INTEGER REFERENCES sessions,
      note TEXT, status TEXT, reason TEXT DEFAULT '', allowedStart TEXT, allowedEnd TEXT,
      outcome TEXT, explanation TEXT, recorded INTEGER DEFAULT 0, correction TEXT,
      UNIQUE(registration,session)
    );
    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY, recipient TEXT REFERENCES people, event INTEGER REFERENCES events,
      message TEXT, seen INTEGER DEFAULT 0, created TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY, actor TEXT REFERENCES people, event INTEGER REFERENCES events,
      subject TEXT REFERENCES people, request INTEGER REFERENCES requests, detail TEXT,
      created TEXT DEFAULT CURRENT_TIMESTAMP
    );`)
  const store = {
    db,
    all: (sql, ...args) => db.prepare(sql).all(...args),
    one: (sql, ...args) => db.prepare(sql).get(...args),
    run: (sql, ...args) => db.prepare(sql).run(...args).lastInsertRowid,
    write(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const value = fn()
        db.exec('COMMIT')
        return value
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
  if (!store.one('SELECT id FROM people LIMIT 1')) store.write(() => seed(store))
  // Give each sample club a distinct organizer, including when reopening an earlier demo.
  store.write(() => {
    for (const [id, name, club] of [
      ['music', 'Sara Roy', 'Music Club'],
      ['code', 'Mohan Jain', 'Coding Club'],
      ['sport', 'Om Shah', 'Basketball Club'],
      ['photo', 'Tia Pillai', 'Photography Club'],
      ['art', 'Neil Bose', 'Design Club'],
    ]) {
      store.run("INSERT OR IGNORE INTO people VALUES(?,?,'Organizer',?)", id, name, club)
      store.run('UPDATE events SET owner=? WHERE club=? AND owner IS NULL', id, club)
    }
  })
  return store
}
