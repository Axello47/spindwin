'use client';
import { useEffect, useMemo, useState } from 'react';

type Subject = { id: string; name: string; hours: number; hard: boolean };
type Settings = { days: boolean[]; start: string; end: string; session: number; brk: number };
type Slot = { start: number; end: number; subject: Subject };

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const KEY = 'spindwin:tool-timetable';
const uid = () => Math.random().toString(36).slice(2, 9);
const DEFAULT: { subjects: Subject[]; s: Settings } = {
  subjects: [
    { id: 'a', name: 'Maths', hours: 4, hard: true },
    { id: 'b', name: 'Biology', hours: 3, hard: false },
    { id: 'c', name: 'English', hours: 2, hard: false },
  ],
  s: { days: [true, true, true, true, true, true, false], start: '16:00', end: '19:00', session: 50, brk: 10 },
};

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const toTime = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fmtTime = (m: number) => new Date(2026, 0, 5, Math.floor(m / 60) % 24, m % 60).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Spread sessions across the week: hard subjects early in the day, no subject twice in a row, no day overloaded with one subject. */
function plan(subjects: Subject[], s: Settings) {
  const live = subjects.filter((x) => x.name.trim() && x.hours > 0);
  const window = toMin(s.end) - toMin(s.start);
  const perDay = Math.max(0, Math.floor((window + s.brk) / (s.session + s.brk)));
  const dayIdx = s.days.map((on, i) => (on ? i : -1)).filter((i) => i >= 0);
  const need = new Map(live.map((x) => [x.id, Math.max(1, Math.round((x.hours * 60) / s.session))]));
  const total = [...need.values()].reduce((a, b) => a + b, 0);
  const capacity = perDay * dayIdx.length;
  const left = new Map(need);
  const grid: Slot[][] = DAYS.map(() => []);
  const cap = (id: string) => Math.max(1, Math.ceil((need.get(id) ?? 0) / Math.max(1, dayIdx.length)) + 1);

  // Even load: each day gets its share, earlier days take the remainder.
  let remaining = Math.min(total, capacity);
  dayIdx.forEach((d, n) => {
    const target = Math.min(perDay, Math.ceil(remaining / (dayIdx.length - n)));
    const today = new Map<string, number>();
    let prev: string | null = null;
    for (let k = 0; k < target; k++) {
      const pool = live.filter((x) => (left.get(x.id) ?? 0) > 0 && x.id !== prev && (today.get(x.id) ?? 0) < cap(x.id));
      if (!pool.length) break;
      pool.sort((a, b) => {
        const score = (x: Subject) => (left.get(x.id)! / need.get(x.id)!) + (x.hard && k < target / 2 ? 0.6 : 0) - (today.get(x.id) ?? 0) * 0.5;
        return score(b) - score(a);
      });
      const pick = pool[0];
      const start = toMin(s.start) + k * (s.session + s.brk);
      grid[d].push({ start, end: start + s.session, subject: pick });
      left.set(pick.id, left.get(pick.id)! - 1);
      today.set(pick.id, (today.get(pick.id) ?? 0) + 1);
      prev = pick.id;
      remaining--;
    }
  });
  const placed = total - [...left.values()].reduce((a, b) => a + b, 0);
  return { grid, total, placed, capacity, perDay, short: live.filter((x) => (left.get(x.id) ?? 0) > 0).map((x) => x.name) };
}

export function Timetable() {
  const [subjects, setSubjects] = useState<Subject[]>(DEFAULT.subjects);
  const [s, setS] = useState<Settings>(DEFAULT.s);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v?.subjects && v?.s) { setSubjects(v.subjects); setS(v.s); }
    } catch { /* defaults */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify({ subjects, s })); }, [subjects, s, loaded]);

  const out = useMemo(() => plan(subjects, s), [subjects, s]);
  const ft = loaded ? fmtTime : toTime; // locale format only after hydration
  const edit = (id: string, p: Partial<Subject>) => setSubjects((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const badWindow = toMin(s.end) <= toMin(s.start);

  return (
    <div className="tool">
      <div className="tt-setup">
        <section className="tool-card" aria-labelledby="tt-subj">
          <h2 id="tt-subj" className="tool-h">1. Your subjects</h2>
          <ul className="tt-subjects" key={loaded ? "saved" : "default"}>
            {subjects.map((x, i) => (
              <li key={x.id}>
                <input className="inp" aria-label={`Subject ${i + 1}`} value={x.name} maxLength={30} placeholder="Subject" onChange={(e) => edit(x.id, { name: e.target.value })} />
                <label className="tt-hours">
                  <input className="inp tnum" type="number" min={0.5} max={30} step={0.5} defaultValue={x.hours} aria-label={`${x.name || 'Subject'} hours per week`}
                    onChange={(e) => { const v = Number(e.target.value); if (e.target.value !== '' && v >= 0.5 && v <= 30) edit(x.id, { hours: v }); }}
                    onBlur={(e) => { const v = Math.min(30, Math.max(0.5, Number(e.target.value) || x.hours)); e.target.value = String(v); edit(x.id, { hours: v }); }} />
                  <span>h/week</span>
                </label>
                <label className="chk"><input type="checkbox" checked={x.hard} onChange={(e) => edit(x.id, { hard: e.target.checked })} /> Hard</label>
                <button type="button" className="sc-del" aria-label={`Remove ${x.name || 'subject'}`} onClick={() => setSubjects((xs) => xs.filter((y) => y.id !== x.id))}>×</button>
              </li>
            ))}
          </ul>
          {subjects.length < 12 && (
            <button type="button" className="btn btn-line btn-sm" onClick={() => setSubjects((xs) => [...xs, { id: uid(), name: '', hours: 2, hard: false }])}>+ Add subject</button>
          )}
        </section>

        <section className="tool-card" aria-labelledby="tt-time">
          <h2 id="tt-time" className="tool-h">2. Your free time</h2>
          <fieldset className="tt-days">
            <legend className="sr-only">Study days</legend>
            {DAYS.map((d, i) => (
              <label key={d} className="day-chip">
                <input type="checkbox" checked={s.days[i]} onChange={(e) => setS({ ...s, days: s.days.map((v, j) => (j === i ? e.target.checked : v)) })} />
                <span>{d}</span>
              </label>
            ))}
          </fieldset>
          <div className="tt-grid2">
            <label className="fld"><span>From</span><input className="inp tnum" type="time" value={s.start} onChange={(e) => setS({ ...s, start: e.target.value })} /></label>
            <label className="fld"><span>Until</span><input className="inp tnum" type="time" value={s.end} onChange={(e) => setS({ ...s, end: e.target.value })} /></label>
            <label className="fld"><span>Session</span>
              <select className="inp" value={s.session} onChange={(e) => setS({ ...s, session: Number(e.target.value) })}>
                {[25, 30, 45, 50, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </label>
            <label className="fld"><span>Break</span>
              <select className="inp" value={s.brk} onChange={(e) => setS({ ...s, brk: Number(e.target.value) })}>
                {[5, 10, 15, 20].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </label>
          </div>
        </section>
      </div>

      <section className="tt-out" aria-labelledby="tt-plan">
        <div className="tt-out-head">
          <h2 id="tt-plan" className="tool-h">Your week</h2>
          <p className="tool-sub tnum" role="status">
            {badWindow ? 'Set an end time after the start time.'
              : out.total === 0 ? 'Add a subject to see your plan.'
              : <>{out.placed} of {out.total} sessions planned · up to {out.perDay} a day</>}
          </p>
        </div>
        {out.short.length > 0 && !badWindow && (
          <p className="tool-warn">Not enough free time for everything. <b>{out.short.join(', ')}</b> still need{out.short.length === 1 ? 's' : ''} more sessions. Add a day, stretch your hours or lower the hours per week.</p>
        )}
        <div className="tt-week">
          {DAYS.map((d, i) => (
            <div key={d} className="tt-day" data-off={!s.days[i] || undefined}>
              <h3>{d}</h3>
              {out.grid[i].length === 0 ? <p className="tt-rest">{s.days[i] ? 'Free' : 'Rest day'}</p> : (
                <ol>
                  {out.grid[i].map((slot, k) => (
                    <li key={k} data-hard={slot.subject.hard || undefined}>
                      <span className="tnum"><time dateTime={toTime(slot.start)}>{ft(slot.start)}</time> · {s.session} min</span>
                      <b>{slot.subject.name}</b>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
        <div className="tool-actions">
          <button type="button" className="btn btn-line" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
        <p className="tool-note">Hard subjects go early, while you’re fresh. Your plan stays in this browser.</p>
      </section>
    </div>
  );
}
