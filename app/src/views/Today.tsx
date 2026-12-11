import { addDays, endOfDay, format, isSameDay, startOfDay } from 'date-fns';
import { ArrowUpRight, BellRing, CornerDownLeft, Play, Plus, WandSparkles } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { askNotifications, notificationsAllowed } from '../lib/notify';
import { getOS } from '../lib/platform';
import { DayTimeline, Sparkline } from '../components/charts';
import { TaskLine, dateOnly } from '../components/TaskLine';
import { Button, CountUp, IconButton, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { parseQuick } from '../lib/nlp';
import { occurrences } from '../lib/recurrence';
import { taskTrackedMs, trackedIn, useEntries, useEvents, useSubs, useTasks } from '../lib/selectors';
import { DAY, fmtDur, fmtMoney, fmtRange, fmtUntil, greeting, nextRenewal } from '../lib/time';
import type { Occurrence } from '../lib/types';
import { useData } from '../store/data';
import { useSession } from '../store/session';
import { useUI } from '../store/ui';

const NARROW = window.matchMedia('(max-width: 480px)').matches;

const SUGGESTIONS = ['Study 2h at 4pm', 'Gym tonight', 'Reply to emails 30m', 'Plan tomorrow 15m'];

export function SettleBar({ autoFocus = false }: { autoFocus?: boolean }) {
  const [text, setText] = useState('');
  const save = useData((s) => s.save);
  const remove = useData((s) => s.remove);
  const toast = useUI((s) => s.toast);
  const parsed = useMemo(() => (text.trim().length > 1 ? parseQuick(text) : null), [text]);
  const submit = () => {
    if (!parsed) return;
    if (parsed.type === 'event' && parsed.start && parsed.end) {
      const ev = save('events', { title: parsed.title, kind: parsed.kind, starts_at: parsed.start.toISOString(), ends_at: parsed.end.toISOString(), remind_minutes: 10 });
      toast(`Added ${parsed.chips.slice(0, 2).join(' · ')}`, { icon: 'check', action: { label: 'Undo', run: () => remove('events', ev.id) } });
    } else {
      const due = new Date(parsed.day); due.setHours(23, 59, 0, 0);
      const t = save('tasks', { title: parsed.title, due_at: due.toISOString(), estimate_minutes: parsed.minutes, tag: parsed.kind === 'study' ? 'Study' : null });
      toast(`Settled for ${parsed.chips[1].toLowerCase()}: ${parsed.title}`, { icon: 'check', action: { label: 'Undo', run: () => remove('tasks', t.id) } });
    }
    setText('');
  };
  return (
    <form className="settle" data-enter onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor="settle-input" className="sr-only">What do you wanna settle today?</label>
      <div className="settle-row">
        <Plus className="settle-ic" aria-hidden="true" />
        <input
          id="settle-input"
          className="settle-input"
          placeholder={NARROW ? "What will you settle today?" : "What do you wanna settle today?"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoFocus={autoFocus}
          maxLength={200}
        />
        <button type="submit" className="settle-go" disabled={!parsed} aria-label="Add">
          <CornerDownLeft />
        </button>
      </div>
      <div className="settle-foot">
        {parsed ? (
          <div className="settle-preview" aria-live="polite">
            {parsed.chips.map((c) => <span key={c} className="chip sm static">{c}</span>)}
            <span className="muted">"{parsed.title}"</span>
          </div>
        ) : (
          <div className="settle-sugg">
            <span className="muted">Try</span>
            {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip sm" onClick={() => setText(s)}>{s}</button>)}
          </div>
        )}
      </div>
    </form>
  );
}

function NextUp({ next, after, now }: { next: Occurrence | null; after: Occurrence[]; now: Date }) {
  const save = useData((s) => s.save);
  const start = useData((s) => s.startTimer);
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  if (!next) {
    return (
      <section className="nextup" data-enter aria-label="Next up">
        <span className="nu-label">Next up</span>
        <h3 className="nu-title">Nothing else on the clock today.</h3>
        <p className="nu-meta">A good moment to settle tomorrow or plan a quiet block.</p>
        <div className="nu-actions">
          <Button variant="hero" size="sm" icon={<WandSparkles />} onClick={() => open({ type: 'planner' })}>Plan a range</Button>
        </div>
      </section>
    );
  }
  const ev = next.event;
  const live = next.start <= now && next.end > now;
  const push = () => {
    if (ev.recurrence) { open({ type: 'event', id: ev.id, on: next.start }); return; }
    const prev = { starts_at: ev.starts_at, ends_at: ev.ends_at };
    save('events', { id: ev.id, starts_at: new Date(new Date(ev.starts_at).getTime() + 15 * 60_000).toISOString(), ends_at: new Date(new Date(ev.ends_at).getTime() + 15 * 60_000).toISOString() });
    toast(`${ev.title} pushed 15 min`, { icon: 'undo', action: { label: 'Undo', run: () => save('events', { id: ev.id, ...prev }) } });
  };
  return (
    <section className="nextup" data-enter aria-label="Next up">
      <span className="nu-label">{live ? <><span className="live-dot" /> Happening now</> : 'Next up'}</span>
      <h3 className="nu-title">{ev.title}</h3>
      <p className="nu-meta tnum">{live ? `Ends ${fmtUntil(next.end, now)}` : `Starts ${fmtUntil(next.start, now)}`} · {fmtRange(next.start, next.end)}{ev.location ? ` · ${ev.location}` : ''}</p>
      <div className="nu-actions">
        {!live && <Button variant="hero-ghost" size="sm" onClick={push}>+15 min</Button>}
        <Button variant="hero" size="sm" icon={<Play />} onClick={() => start({ kind: ev.kind === 'study' ? 'study' : ev.kind === 'shift' ? 'shift' : 'focus', eventId: ev.id, label: ev.title })}>Start</Button>
        <IconButton label="Open" tone="on-hero" size="sm" onClick={() => open({ type: 'event', id: ev.id, on: next.start })}><ArrowUpRight /></IconButton>
      </div>
      {after.length > 0 && (
        <div className="nu-after">
          <span className="nu-label">After that</span>
          {after.slice(0, 3).map((o) => (
            <button key={o.key} type="button" className="nu-row" onClick={() => open({ type: 'event', id: o.event.id, on: o.start })}>
              <span className="tnum">{format(o.start, 'HH:mm')}</span>
              <span className="t">{o.event.title}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}


/** Android: reminders can't pop up until notifications are allowed. Shown only while they're off. */
function NotifNudge() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    void getOS().then(async (os) => { if (os === 'android') setOff(!(await notificationsAllowed())); });
  }, []);
  if (!off) return null;
  return (
    <section className="card card-pad notif-nudge" role="status">
      <BellRing aria-hidden="true" />
      <div><b>Notifications are off</b><span>Turn them on so reminders and alarms pop up, even when Spindwin is closed.</span></div>
      <Button size="sm" onClick={async () => {
        const ok = await askNotifications();
        if (ok) setOff(false); else useUI.getState().toast('Android blocked the prompt. Open Settings → Apps → Spindwin → Notifications.', { icon: 'info' });
      }}>Turn on</Button>
    </section>
  );
}

export default function Today() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(30_000);
  const tasks = useTasks();
  const events = useEvents();
  const entries = useEntries();
  const subs = useSubs();
  const profile = useData((s) => s.profile);
  const session = useSession((s) => s.session);
  const go = useUI((s) => s.go);
  const open = useUI((s) => s.open);

  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const dayStart = startOfDay(now);
  const dayEnd = endOfDay(now);
  const todays = useMemo(() => occurrences(events, dayStart, addDays(dayStart, 1)), [events, dayStart.getTime()]);
  const upcoming = useMemo(() => occurrences(events, now, addDays(dayStart, 2)).filter((o) => o.end > now && !o.event.all_day), [events, Math.floor(now.getTime() / 60_000)]);
  const next = upcoming[0] ?? null;
  const after = upcoming.slice(1).filter((o) => isSameDay(o.start, now));

  const top = tasks.filter((t) => !t.parent_id);
  const todayTasks = top.filter((t) => {
    if (t.status === 'done') return t.completed_at ? isSameDay(new Date(t.completed_at), now) : false;
    if (t.status === 'doing') return true;
    return !!t.due_at && new Date(t.due_at) <= dayEnd;
  });
  const left = todayTasks.filter((t) => t.status !== 'done');
  const sorted = [...left.sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? '') || a.priority - b.priority), ...todayTasks.filter((t) => t.status === 'done')];

  const focused = trackedIn(entries, dayStart, dayEnd, now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(dayStart, i - 6);
    return trackedIn(entries, d, addDays(d, 1), now).total / 60_000;
  });

  const renewals = subs
    .filter((s) => s.status === 'active' || s.status === 'trial')
    .map((s) => ({ s, date: nextRenewal(s.next_renewal, s.cycle, s.auto_renew, now) }))
    .filter((r) => r.date.getTime() - dayStart.getTime() <= 7 * DAY)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const firstRenewal = renewals[0];
  const daysTo = (d: Date) => Math.round((startOfDay(d).getTime() - dayStart.getTime()) / DAY);

  const name = profile?.display_name?.split(' ')[0] || (session ? session.user.email?.split('@')[0] : null);
  const empty = todays.length === 0 && left.length === 0;

  return (
    <div className="page today" ref={rootRef}>
      <NotifNudge />
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">{format(now, 'EEEE, MMMM d')}</p>
          <h1 className="greet"><span data-rise-wrap><span data-rise>{greeting(now)}{name ? `, ${name}` : ''}</span></span></h1>
        </div>
        <div className="head-actions" data-enter>
          <Button variant="secondary" icon={<WandSparkles />} onClick={() => open({ type: 'planner' })}>Plan a range</Button>
          <Button icon={<Plus />} onClick={() => open({ type: 'event', draft: {} })}>New event</Button>
        </div>
      </header>

      <SettleBar />

      <section className="kpis" aria-label="Today at a glance">
        <article className="kpi hero" data-enter>
          <span className="kpi-label">Focused today</span>
          <span className="kpi-value"><CountUp value={focused.total / 60_000} format={(n) => fmtDur(n * 60_000)} /></span>
          <span className="kpi-cap"><span>{focused.byKind.study ? `Study ${fmtDur(focused.byKind.study)}` : 'Study 0m'} · {focused.byKind.shift ? `Shift ${fmtDur(focused.byKind.shift)}` : 'Shift 0m'}</span></span>
          <Sparkline values={week} label="Tracked time over the last 7 days" />
        </article>
        <article className="kpi" data-enter>
          <span className="kpi-label">Tasks left today</span>
          <span className="kpi-value"><CountUp value={left.length} format={(n) => String(Math.round(n))} /></span>
          <span className="kpi-cap"><span>{todayTasks.length ? `${todayTasks.length - left.length} of ${todayTasks.length} settled` : 'Nothing due today'}</span></span>
          <IconButton label="Open tasks" size="sm" onClick={() => go('tasks')}><ArrowUpRight /></IconButton>
        </article>
        <article className="kpi" data-enter>
          <span className="kpi-label">Next on the clock</span>
          <span className="kpi-value tnum">{next ? (next.start <= now ? 'Now' : fmtUntil(next.start, now).replace('in ', '')) : '—'}</span>
          <span className="kpi-cap"><span>{next ? `${next.event.title} · ${format(next.start, 'HH:mm')}` : 'Your calendar is clear'}</span></span>
          <IconButton label="Open calendar" size="sm" onClick={() => go('calendar')}><ArrowUpRight /></IconButton>
        </article>
        <article className="kpi" data-enter>
          <span className="kpi-label">Renewals this week</span>
          <span className="kpi-value"><CountUp value={renewals.length} format={(n) => String(Math.round(n))} /></span>
          <span className="kpi-cap">
            {firstRenewal && daysTo(firstRenewal.date) <= 3 && <span className="live-dot" aria-hidden="true" />}
            <span>{firstRenewal ? `${firstRenewal.s.name} ${daysTo(firstRenewal.date) === 0 ? 'today' : daysTo(firstRenewal.date) === 1 ? 'tomorrow' : `in ${daysTo(firstRenewal.date)} days`} · ${fmtMoney(firstRenewal.s.price, firstRenewal.s.currency)}` : 'No surprises coming'}</span>
          </span>
          <IconButton label="Open subscriptions" size="sm" onClick={() => go('subscriptions')}><ArrowUpRight /></IconButton>
        </article>
      </section>

      <div className="today-grid">
        <section className="card card-pad today-day" data-enter aria-label="Today's plan">
          <div className="card-head">
            <h2>Today</h2>
            <span className="sub">{todays.length} on the calendar · {left.length} to settle</span>
            <span className="spacer" />
            <Button variant="ghost" size="sm" onClick={() => go('calendar')}>Calendar</Button>
          </div>
          {empty ? (
            <div className="empty">
              <h3>Your day's wide open.</h3>
              <p>What do you wanna settle? Type it above, like "study 2h at 4pm", or let Spindwin fit your tasks into a free stretch.</p>
              <div className="chips">
                <Button size="sm" icon={<WandSparkles />} onClick={() => open({ type: 'planner' })}>Plan a range</Button>
                <Button size="sm" variant="secondary" onClick={() => open({ type: 'event', draft: { kind: 'study' } })}>Add a study block</Button>
                <Button size="sm" variant="secondary" onClick={() => open({ type: 'event', draft: { kind: 'shift' } })}>Add a shift</Button>
              </div>
            </div>
          ) : (
            <>
              <DayTimeline day={dayStart} items={todays} now={now} onOpen={(o) => open({ type: 'event', id: o.event.id, on: o.start })} />
              <div className="today-tasks">
                <h3 className="mini-h">Today's tasks</h3>
                {todayTasks.length > 0 && (
                  <div className="day-progress">
                    <progress max={todayTasks.length} value={todayTasks.length - left.length} aria-label="Tasks done today" />
                    <span className="tnum">{todayTasks.length - left.length} of {todayTasks.length} done</span>
                  </div>
                )}
                {sorted.length === 0 && <p className="muted">No tasks due today. Add one above.</p>}
                {sorted.slice(0, 8).map((t) => {
                  const subsOf = tasks.filter((x) => x.parent_id === t.id);
                  return (
                    <TaskLine
                      key={t.id}
                      task={t}
                      tracked={taskTrackedMs(t.id, tasks, entries, now)}
                      subCount={subsOf.length}
                      subDone={subsOf.filter((x) => x.status === 'done').length}
                      showDue={!dateOnly(t.due_at)}
                      onOpen={() => open({ type: 'task', id: t.id })}
                    />
                  );
                })}
                {sorted.length > 8 && <Button variant="ghost" size="sm" onClick={() => go('tasks')}>See all {sorted.length}</Button>}
              </div>
            </>
          )}
        </section>

        <div className="today-side">
          <NextUp next={next} after={after} now={now} />
          <section className="card card-pad renewals" data-enter aria-label="Renewals soon">
            <div className="card-head">
              <h2>Renewals soon</h2>
              <span className="spacer" />
              <IconButton label="Open subscriptions" size="sm" onClick={() => go('subscriptions')}><ArrowUpRight /></IconButton>
            </div>
            {renewals.length === 0 ? (
              <p className="muted">Nothing renews this week. Add the subscriptions you pay for and Spindwin will warn you before each charge.</p>
            ) : (
              <ul className="ren-list">
                {renewals.slice(0, 4).map(({ s, date }) => {
                  const n = daysTo(date);
                  return (
                    <li key={s.id}>
                      <button type="button" onClick={() => open({ type: 'sub', id: s.id })}>
                        <span className="t">{s.name}</span>
                        <span className={`when ${n <= 3 ? 'signal' : ''}`}>{n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`}</span>
                        <span className="p tnum">{fmtMoney(s.price, s.currency)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
