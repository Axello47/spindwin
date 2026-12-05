import { addDays, endOfDay, format, isSameDay, startOfDay } from 'date-fns';
import { CircleCheck, CornerDownLeft, ListTodo, Timer } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TaskLine } from '../components/TaskLine';
import { Segmented, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { parseQuick } from '../lib/nlp';
import { taskTrackedMs, trackedIn, useEntries, useTasks } from '../lib/selectors';
import { fmtDur } from '../lib/time';
import type { Task } from '../lib/types';
import { useData } from '../store/data';
import { useUI } from '../store/ui';

const NARROW = window.matchMedia('(max-width: 480px)').matches;

type Filter = 'today' | 'upcoming' | 'someday' | 'done' | 'all';
const DEFAULT_TAGS = ['Study', 'Work', 'Personal'];

export default function Tasks() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(60_000);
  const tasks = useTasks();
  const entries = useEntries();
  const save = useData((s) => s.save);
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  const [filter, setFilter] = useState<Filter>(() => (localStorage.getItem('spindwin:task-filter') as Filter) || 'today');
  const [tag, setTag] = useState<string | null>(null);
  const [text, setText] = useState('');

  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const top = tasks.filter((t) => !t.parent_id);
  const dayEnd = endOfDay(now);
  const tags = useMemo(() => Array.from(new Set([...DEFAULT_TAGS, ...top.map((t) => t.tag).filter(Boolean) as string[]])), [top]);

  const matches = (t: Task) => {
    if (tag && t.tag !== tag) return false;
    switch (filter) {
      case 'today': return t.status !== 'done' && (t.status === 'doing' || (!!t.due_at && new Date(t.due_at) <= dayEnd));
      case 'upcoming': return t.status !== 'done' && !!t.due_at && new Date(t.due_at) > dayEnd;
      case 'someday': return t.status !== 'done' && !t.due_at;
      case 'done': return t.status === 'done';
      default: return true;
    }
  };
  const list = top.filter(matches).sort((a, b) => {
    if (filter === 'done') return (b.completed_at ?? '').localeCompare(a.completed_at ?? '');
    return (a.due_at ?? '9').localeCompare(b.due_at ?? '9') || a.priority - b.priority || a.position - b.position;
  });

  const groups: { label: string; items: Task[] }[] = [];
  if (filter === 'upcoming') {
    for (const t of list) {
      const d = new Date(t.due_at!);
      const label = isSameDay(d, addDays(now, 1)) ? 'Tomorrow' : format(d, 'EEEE, MMM d');
      const g = groups.find((x) => x.label === label);
      if (g) g.items.push(t); else groups.push({ label, items: [t] });
    }
  } else groups.push({ label: '', items: list });

  const openCount = top.filter((t) => t.status !== 'done').length;
  const doneToday = top.filter((t) => t.status === 'done' && t.completed_at && isSameDay(new Date(t.completed_at), now)).length;
  const trackedToday = trackedIn(entries.filter((e) => e.kind === 'task'), startOfDay(now), dayEnd, now).total;

  const parsed = text.trim().length > 1 ? parseQuick(text) : null;
  const add = () => {
    if (!parsed) return;
    let due: string | null = null;
    if (parsed.start) due = parsed.start.toISOString();
    else if (filter !== 'someday' && (filter !== 'all' || /today|tomorrow|tonight|mon|tue|wed|thu|fri|sat|sun/i.test(text))) {
      const d = new Date(parsed.day); d.setHours(23, 59, 0, 0); due = d.toISOString();
    }
    save('tasks', { title: parsed.title, due_at: due, estimate_minutes: parsed.minutes, tag: tag ?? (parsed.kind === 'study' ? 'Study' : null) });
    toast(`Added: ${parsed.title}`, { icon: 'check' });
    setText('');
  };

  return (
    <div className="page tasks" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">Break big things into steps you can time</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>Tasks</span></span></h1>
        </div>
        <div className="ministats" data-enter>
          <div className="ministat"><span className="ic"><ListTodo /></span><div><b className="tnum">{openCount}</b><span>Open</span></div></div>
          <div className="ministat"><span className="ic"><CircleCheck /></span><div><b className="tnum">{doneToday}</b><span>Settled today</span></div></div>
          <div className="ministat"><span className="ic"><Timer /></span><div><b className="tnum">{fmtDur(trackedToday)}</b><span>On tasks today</span></div></div>
        </div>
      </header>

      <section className="card card-pad tasks-card" data-enter>
        <div className="tasks-bar">
          <Segmented<Filter>
            label="Show"
            value={filter}
            onChange={(f) => { setFilter(f); localStorage.setItem('spindwin:task-filter', f); }}
            options={[{ value: 'today', label: 'Today' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'someday', label: 'Someday' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }]}
          />
          <div className="tag-row" role="group" aria-label="Filter by tag">
            {tags.map((t) => (
              <button key={t} type="button" className="chip sm" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>{t}</button>
            ))}
          </div>
        </div>

        <form className="task-add" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <label htmlFor="task-add" className="sr-only">Add a task</label>
          <input id="task-add" className="input" placeholder={NARROW ? 'Add a task, like "essay 1h"' : 'Add a task, like "essay intro 1h tomorrow"'} value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" />
          <button type="submit" className="settle-go" disabled={!parsed} aria-label="Add task"><CornerDownLeft /></button>
          {parsed && <div className="settle-preview">{parsed.chips.map((c) => <span key={c} className="chip sm static">{c === 'Task' ? (filter === 'someday' ? 'Someday' : 'Task') : c}</span>)}</div>}
        </form>

        {list.length === 0 ? (
          <div className="empty">
            <h3>{filter === 'done' ? 'Nothing settled yet.' : filter === 'today' ? 'Nothing due today.' : 'Nothing here yet.'}</h3>
            <p>{filter === 'done' ? 'Tasks you check off land here, with the time they really took.' : 'Add something above. Big task? Open it and break it into steps, each with its own timer.'}</p>
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.label || 'all'} className="task-group">
              {g.label && <h3 className="mini-h">{g.label}</h3>}
              {g.items.map((t) => {
                const subs = tasks.filter((x) => x.parent_id === t.id);
                return (
                  <TaskLine
                    key={t.id}
                    task={t}
                    tracked={taskTrackedMs(t.id, tasks, entries, now)}
                    subCount={subs.length}
                    subDone={subs.filter((x) => x.status === 'done').length}
                    showDue={filter !== 'upcoming'}
                    onOpen={() => open({ type: 'task', id: t.id })}
                  />
                );
              })}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
