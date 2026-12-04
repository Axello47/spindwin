import { addDays, format, isSameDay, startOfDay, startOfWeek } from 'date-fns';
import { BookOpen, Briefcase, Play, Repeat, Square, Target, Trash2, Zap } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { WeekBars } from '../components/charts';
import { Button, CountUp, Field, IconButton, Segmented, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { entryMs, trackedIn, useEntries, useTasks } from '../lib/selectors';
import { fmtClock, fmtDur, fmtMoney, hhmm } from '../lib/time';
import type { EntryKind } from '../lib/types';
import { useActiveEntry, useData } from '../store/data';
import { useUI } from '../store/ui';

const KIND_OPTS: { value: EntryKind; label: string }[] = [
  { value: 'study', label: 'Study' }, { value: 'shift', label: 'Shift' }, { value: 'focus', label: 'Focus' }, { value: 'task', label: 'Task' },
];
const KIND_IC = { study: BookOpen, shift: Briefcase, focus: Zap, task: Target };

function TimerCard() {
  const active = useActiveEntry();
  const tasks = useTasks();
  const start = useData((s) => s.startTimer);
  const stop = useData((s) => s.stopTimer);
  const toast = useUI((s) => s.toast);
  const now = useNow(1000);
  const [kind, setKind] = useState<EntryKind>('study');
  const [label, setLabel] = useState('');
  const [taskId, setTaskId] = useState('');
  const open = tasks.filter((t) => t.status !== 'done');
  const running = !!active;
  const shownKind = active?.kind ?? kind;
  const elapsed = active ? entryMs(active, now) : 0;
  return (
    <section className="timer-card" data-enter aria-label="Timer">
      <div className="timer-top">
        <Segmented label="What are you timing?" tone="on-hero" value={shownKind} options={KIND_OPTS} onChange={setKind} disabled={running} />
        {running && <span className="timer-live"><span className="live-dot" /> Running since {hhmm(new Date(active!.started_at))}</span>}
      </div>
      <div className="timer-digits tnum" role="timer" aria-live="off">{fmtClock(elapsed)}</div>
      <div className="timer-bottom">
        {running ? (
          <p className="timer-what">{active!.label || (active!.kind === 'shift' ? 'Shift' : 'Focus session')}</p>
        ) : shownKind === 'task' ? (
          <select className="select timer-input" value={taskId} onChange={(e) => setTaskId(e.target.value)} aria-label="Task">
            <option value="">Pick a task…</option>
            {open.map((t) => <option key={t.id} value={t.id}>{t.parent_id ? '↳ ' : ''}{t.title}</option>)}
          </select>
        ) : (
          <input className="input timer-input" placeholder={shownKind === 'study' ? 'What are you studying?' : shownKind === 'shift' ? 'Where are you working?' : 'What are you focusing on?'} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} aria-label="Label" />
        )}
        {running ? (
          <Button variant="hero" size="lg" icon={<Square />} onClick={() => { stop(); toast(`Logged ${fmtDur(elapsed)}`, { icon: 'check' }); }}>Stop</Button>
        ) : (
          <Button
            variant="hero"
            size="lg"
            icon={<Play />}
            disabled={kind === 'task' && !taskId}
            onClick={() => {
              const t = tasks.find((x) => x.id === taskId);
              start({ kind, taskId: kind === 'task' ? taskId : null, label: kind === 'task' ? t?.title ?? null : label.trim() || null });
              setLabel('');
            }}
          >
            Start
          </Button>
        )}
      </div>
    </section>
  );
}

export default function Time() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(60_000);
  const entries = useEntries();
  const remove = useData((s) => s.remove);
  const restore = useData((s) => s.restore);
  const weekStartsOn = (useData((s) => s.profile?.week_starts_on) === 0 ? 0 : 1) as 0 | 1;
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  const [rate, setRate] = useState(() => localStorage.getItem('spindwin:hourly-rate') ?? '');

  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const weekStart = startOfWeek(now, { weekStartsOn });
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    const t = trackedIn(entries, d, addDays(d, 1), now);
    return { label: format(d, 'EEE'), study: t.byKind.study, shift: t.byKind.shift, other: t.byKind.focus + t.byKind.task, date: d };
  }), [entries, weekStart.getTime(), Math.floor(now.getTime() / 60_000)]);
  const todayIndex = days.findIndex((d) => isSameDay(d.date, now));
  const week = trackedIn(entries, weekStart, addDays(weekStart, 7), now);
  const recent = entries.filter((e) => new Date(e.started_at) >= addDays(startOfDay(now), -13)).slice(0, 14);
  const hourly = Number(rate) || 0;

  return (
    <div className="page time" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">Know where the hours actually went</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>Time</span></span></h1>
        </div>
        <div className="head-actions" data-enter>
          <Button variant="secondary" icon={<Repeat />} onClick={() => open({ type: 'event', draft: { kind: 'shift', recurrence: 'weekly', title: 'Shift' } })}>Set up recurring shifts</Button>
        </div>
      </header>

      <div className="time-grid">
        <TimerCard />
        <section className="card card-pad week-card" data-enter aria-label="This week">
          <div className="card-head">
            <h2>This week</h2>
            <span className="sub tnum"><CountUp value={week.total / 60_000} format={(n) => fmtDur(n * 60_000)} /> tracked</span>
          </div>
          <WeekBars days={days} todayIndex={todayIndex} />
          <div className="legend">
            <span><i style={{ background: 'var(--ink)' }} />Study</span>
            <span><i style={{ background: 'var(--hatch), var(--surface-3)' }} />Shifts</span>
            <span><i style={{ background: 'var(--ink-3)' }} />Focus and tasks</span>
          </div>
        </section>
      </div>

      <div className="time-grid lower">
        <section className="card card-pad" data-enter aria-label="Totals">
          <div className="card-head"><h2>Totals this week</h2></div>
          <dl className="totals">
            <div><dt>Study</dt><dd className="tnum">{fmtDur(week.byKind.study)}</dd></div>
            <div><dt>Shifts</dt><dd className="tnum">{fmtDur(week.byKind.shift)}</dd></div>
            <div><dt>Focus</dt><dd className="tnum">{fmtDur(week.byKind.focus)}</dd></div>
            <div><dt>Tasks</dt><dd className="tnum">{fmtDur(week.byKind.task)}</dd></div>
          </dl>
          <div className="divider" />
          <div className="earn">
            <Field label="Hourly rate for shifts (optional)" htmlFor="rate" hint="Stays on this device. Used to estimate this week's pay.">
              <input id="rate" className="input" inputMode="decimal" placeholder="e.g. 15" value={rate} onChange={(e) => { setRate(e.target.value); localStorage.setItem('spindwin:hourly-rate', e.target.value); }} />
            </Field>
            {hourly > 0 && <p className="earn-out">Estimated pay this week: <b className="tnum">{fmtMoney((week.byKind.shift / 3_600_000) * hourly)}</b></p>}
          </div>
        </section>

        <section className="card card-pad" data-enter aria-label="Recent sessions">
          <div className="card-head"><h2>Recent sessions</h2><span className="sub">last 2 weeks</span></div>
          {recent.length === 0 ? (
            <div className="empty">
              <h3>No sessions yet.</h3>
              <p>Start the timer when you sit down to study or clock in for a shift. Spindwin adds it up for you.</p>
            </div>
          ) : (
            <ul className="sessions">
              {recent.map((e) => {
                const Ic = KIND_IC[e.kind];
                const s = new Date(e.started_at);
                return (
                  <li key={e.id}>
                    <span className="ic"><Ic aria-hidden="true" /></span>
                    <div className="s-main">
                      <span className="t">{e.label || (e.kind === 'shift' ? 'Shift' : e.kind === 'study' ? 'Study' : 'Focus')}</span>
                      <span className="m tnum">{format(s, 'EEE d MMM')} · {hhmm(s)}–{e.ended_at ? hhmm(new Date(e.ended_at)) : 'now'}</span>
                    </div>
                    <span className="d tnum">{e.ended_at ? fmtDur(entryMs(e)) : <span className="signal">Live</span>}</span>
                    {e.ended_at && (
                      <IconButton label="Delete session" size="sm" tone="plain" onClick={() => { remove('time_entries', e.id); toast('Session deleted', { icon: 'undo', action: { label: 'Undo', run: () => restore('time_entries', e.id) } }); }}>
                        <Trash2 />
                      </IconButton>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
