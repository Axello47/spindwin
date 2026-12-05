import { format, isToday, isTomorrow, isYesterday } from 'date-fns';
import { Bell, BellOff } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Button, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { computeReminders, type ReminderItem } from '../lib/reminders';
import { live, useData } from '../store/data';
import { useUI } from '../store/ui';

const dayLabel = (t: number) => (isToday(t) ? 'Today' : isTomorrow(t) ? 'Tomorrow' : isYesterday(t) ? 'Yesterday' : format(t, 'EEE d MMM'));

function Item({ r, past }: { r: ReminderItem; past?: boolean }) {
  return (
    <li className="nf-item" data-past={past || undefined}>
      <span className="nf-when tnum"><b>{format(r.at, 'HH:mm')}</b><span>{dayLabel(r.at)}</span></span>
      <span className="nf-text"><b>{r.title}</b>{r.body && <span>{r.body}</span>}</span>
    </li>
  );
}

/** Phone-sized home for check-ins and reminders: what already went off, and what's coming next. */
export default function Notifications() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(60_000);
  const events = useData((s) => s.events);
  const tasks = useData((s) => s.tasks);
  const subs = useData((s) => s.subscriptions);
  const profile = useData((s) => s.profile);
  const fired = useUI((s) => s.fired);
  const go = useUI((s) => s.go);

  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const { earlier, next } = useMemo(() => {
    const from = new Date(now.getTime() - 24 * 3600_000);
    const all = computeReminders({ events: live(events), tasks: live(tasks), subs: live(subs), profile, now: from, horizonDays: 3 });
    const seen = new Set<string>();
    const earlier: ReminderItem[] = [];
    for (const f of fired) { seen.add(f.id); earlier.push(f); }
    for (const r of all) if (r.at <= now.getTime() && !seen.has(r.id)) earlier.push(r);
    earlier.sort((a, b) => b.at - a.at);
    const next = all.filter((r) => r.at > now.getTime() && r.at <= now.getTime() + 48 * 3600_000);
    return { earlier, next };
  }, [events, tasks, subs, profile, fired, now]);

  return (
    <div className="page notifications" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">Check-ins and reminders</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>Notifications</span></span></h1>
        </div>
      </header>

      <section className="card card-pad" data-enter>
        <div className="card-head"><h2>Coming up</h2><span className="sub">Next 48 hours</span></div>
        {next.length ? <ul className="nf-list">{next.map((r) => <Item key={r.id} r={r} />)}</ul> : (
          <div className="empty"><h3>Nothing scheduled</h3><p>Add an event with a reminder, a task with a time, or a subscription, and it shows up here.</p></div>
        )}
      </section>

      <section className="card card-pad" data-enter>
        <div className="card-head"><h2>Earlier</h2><span className="sub">Last 24 hours</span></div>
        {earlier.length ? <ul className="nf-list">{earlier.map((r) => <Item key={r.id} r={r} past />)}</ul> : (
          <div className="empty"><h3>All quiet</h3><p>Your morning check-in and reminders land here after they go off.</p></div>
        )}
      </section>

      <section className="card card-pad nf-foot" data-enter>
        {profile?.nudges_enabled === false ? <BellOff aria-hidden="true" /> : <Bell aria-hidden="true" />}
        <p>{profile?.nudges_enabled === false ? 'Daily check-ins are off.' : `Check-ins at ${profile?.nudge_morning?.slice(0, 5) ?? '08:30'} and ${profile?.nudge_evening?.slice(0, 5) ?? '20:30'}.`}</p>
        <Button size="sm" variant="secondary" onClick={() => go('settings')}>Change</Button>
      </section>
    </div>
  );
}
