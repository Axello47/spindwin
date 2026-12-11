import { addDays, format, startOfDay } from 'date-fns';
import { Play, Plus, Scissors, Square, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { dateOnly } from '../components/TaskLine';
import { Button, Check, Field, IconButton, Segmented, Sheet, SubTile } from '../components/ui';
import { planRange } from '../lib/planner';
import { PRESETS } from '../lib/presets';
import { occurrences, recurrenceLabel } from '../lib/recurrence';
import { entryMs, taskTrackedMs, useEntries, useEvents, useTasks } from '../lib/selectors';
import { CURRENCIES } from '../lib/presets';
import { cycleLabel, fmtDur, fmtMoney, hhmm, parseYmd } from '../lib/time';
import type { Cycle, EventRow, Kind, Recurrence, SubStatus } from '../lib/types';
import { useActiveEntry, useData } from '../store/data';
import { useUI, type Panel } from '../store/ui';

const pad = (n: number) => String(n).padStart(2, '0');
const toDate = (d: Date) => format(d, 'yyyy-MM-dd');
const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const combine = (date: string, time: string) => { const [y, m, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h || 0, mi || 0, 0, 0); };

function InlineDelete({ onConfirm, label = 'Delete' }: { onConfirm: () => void; label?: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <Button variant="ghost" className="foot-del" aria-label={label} icon={<Trash2 />} onClick={() => setArmed(true)}>{label}</Button>;
  return (
    <span className="confirm-inline">Sure?
      <Button size="sm" variant="danger" onClick={onConfirm}>Yes, delete</Button>
      <Button size="sm" variant="ghost" onClick={() => setArmed(false)}>Keep</Button>
    </span>
  );
}

/* ================= Event ================= */
function EventPanel({ id, draft, on, onClose, open }: { id?: string; draft?: Partial<EventRow>; on?: Date; onClose: () => void; open: boolean }) {
  const existing = useData((s) => (id ? s.events[id] : undefined));
  const tasks = useTasks();
  const save = useData((s) => s.save);
  const remove = useData((s) => s.remove);
  const restore = useData((s) => s.restore);
  const toast = useUI((s) => s.toast);
  const init = useMemo(() => {
    const base = existing ?? draft ?? {};
    const now = new Date();
    const s = base.starts_at ? new Date(base.starts_at) : new Date(Math.ceil(now.getTime() / 1_800_000) * 1_800_000);
    const e = base.ends_at ? new Date(base.ends_at) : new Date(s.getTime() + 3_600_000);
    return { title: base.title ?? '', kind: (base.kind ?? 'event') as Kind, date: toDate(s), start: toTime(s), end: toTime(e), allDay: base.all_day ?? false, rec: (base.recurrence ?? 'none') as Recurrence | 'none', until: base.recurrence_until ?? '', remind: base.remind_minutes === null ? 'none' : String(base.remind_minutes ?? 10), location: base.location ?? '', notes: base.notes ?? '', taskId: base.task_id ?? '' };
  }, [existing?.id, draft]);
  const [f, setF] = useState(init);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const day = existing?.recurrence && on ? format(on, 'yyyy-MM-dd') : null;
  const skipDay = () => {
    if (!id || !day) return;
    const before = existing?.skip_dates ?? [];
    save('events', { id, skip_dates: [...before, day] });
    toast(`Skipped on ${format(on!, 'EEE d MMM')}`, { icon: 'undo', action: { label: 'Undo', run: () => save('events', { id, skip_dates: before }) } });
    onClose();
  };
  // A one-off copy of this event on another day, same times.
  const [copyTo, setCopyTo] = useState('');
  const copy = () => {
    if (!existing || !copyTo) return;
    const from = new Date(existing.starts_at);
    const s = combine(copyTo, toTime(from));
    const e = new Date(s.getTime() + (new Date(existing.ends_at).getTime() - from.getTime()));
    const ev = save('events', { title: existing.title, kind: existing.kind, notes: existing.notes, location: existing.location, all_day: existing.all_day, remind_minutes: existing.remind_minutes, task_id: existing.task_id, starts_at: s.toISOString(), ends_at: e.toISOString() });
    toast(`Copied to ${format(s, 'EEE d MMM')}`, { icon: 'check', action: { label: 'Undo', run: () => remove('events', ev.id) } });
    onClose();
  };

  const submit = () => {
    if (!f.title.trim()) { setErr('Give it a name.'); return; }
    let s = combine(f.date, f.allDay ? '00:00' : f.start);
    let e = combine(f.date, f.allDay ? '23:59' : f.end);
    if (e <= s) e = new Date(s.getTime() + (f.end < f.start ? 24 * 3_600_000 - (s.getTime() - combine(f.date, f.end).getTime()) : 3_600_000));
    if (e <= s) e = new Date(s.getTime() + 3_600_000);
    if (f.allDay) { s = startOfDay(s); }
    save('events', {
      id, title: f.title.trim(), kind: f.kind, starts_at: s.toISOString(), ends_at: e.toISOString(), all_day: f.allDay,
      recurrence: f.rec === 'none' ? null : f.rec, recurrence_until: f.rec === 'none' || !f.until ? null : f.until,
      remind_minutes: f.remind === 'none' ? null : Number(f.remind), location: f.location.trim() || null, notes: f.notes.trim() || null, task_id: f.taskId || null,
    });
    toast(id ? 'Saved' : `Added to ${format(s, 'EEE d MMM')}`, { icon: 'check' });
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={id ? 'Edit' : 'New event'} footer={<>
      {id && <InlineDelete label={day ? 'Delete all' : 'Delete'} onConfirm={() => { remove('events', id); toast('Deleted', { icon: 'undo', action: { label: 'Undo', run: () => restore('events', id) } }); onClose(); }} />}
      <span className="spacer" />
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button onClick={submit}>{id ? 'Save' : 'Add'}</Button>
    </>}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Title" htmlFor="ev-title" error={err}>
          <input id="ev-title" data-autofocus className="input" value={f.title} onChange={(e) => { set('title', e.target.value); setErr(null); }} placeholder="e.g. Chemistry revision" maxLength={200} />
        </Field>
        <Segmented<Kind> label="Type" block value={f.kind} onChange={(k) => set('kind', k)} options={[{ value: 'event', label: 'Event' }, { value: 'study', label: 'Study' }, { value: 'shift', label: 'Shift' }, { value: 'personal', label: 'Personal' }]} />
        <Field label="Date" htmlFor="ev-date"><input id="ev-date" type="date" className="input" value={f.date} onChange={(e) => set('date', e.target.value)} /></Field>
        {!f.allDay && (
          <div className="row-2">
            <Field label="Starts" htmlFor="ev-s"><input id="ev-s" type="time" className="input" value={f.start} onChange={(e) => set('start', e.target.value)} /></Field>
            <Field label="Ends" htmlFor="ev-e"><input id="ev-e" type="time" className="input" value={f.end} onChange={(e) => set('end', e.target.value)} /></Field>
          </div>
        )}
        <label className="hstack" style={{ fontSize: 14, fontWeight: 550 }}>
          <input type="checkbox" checked={f.allDay} onChange={(e) => set('allDay', e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} /> All day
        </label>
        <div className="row-2">
          <Field label="Repeat" htmlFor="ev-rec" hint={id && existing?.recurrence ? 'Changes apply to every repeat.' : undefined}>
            <select id="ev-rec" className="select" value={f.rec} onChange={(e) => set('rec', e.target.value as Recurrence | 'none')}>
              {Object.entries(recurrenceLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Remind me" htmlFor="ev-rem">
            <select id="ev-rem" className="select" value={f.remind} onChange={(e) => set('remind', e.target.value)}>
              <option value="none">No reminder</option><option value="0">When it starts</option><option value="5">5 min before</option><option value="10">10 min before</option><option value="15">15 min before</option><option value="30">30 min before</option><option value="60">1 hour before</option><option value="1440">1 day before</option>
            </select>
          </Field>
        </div>
        {day && (
          <div className="skip-day">
            <span>Only cancel this one?</span>
            <Button size="sm" variant="secondary" onClick={skipDay}>Skip on {format(on!, 'EEE d MMM')}</Button>
          </div>
        )}
        {f.rec !== 'none' && <Field label="Repeat until (optional)" htmlFor="ev-until"><input id="ev-until" type="date" className="input" value={f.until} onChange={(e) => set('until', e.target.value)} /></Field>}
        <Field label="Location" htmlFor="ev-loc"><input id="ev-loc" className="input" value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Optional" maxLength={120} /></Field>
        <Field label="Linked task" htmlFor="ev-task">
          <select id="ev-task" className="select" value={f.taskId} onChange={(e) => set('taskId', e.target.value)}>
            <option value="">None</option>
            {tasks.filter((t) => !t.parent_id && (t.status !== 'done' || t.id === f.taskId)).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </Field>
        <Field label="Notes" htmlFor="ev-notes"><textarea id="ev-notes" className="textarea" value={f.notes} onChange={(e) => set('notes', e.target.value)} maxLength={2000} /></Field>
        {existing && (
          <Field label="Copy to another day" htmlFor="ev-copy">
            <div className="hstack" style={{ gap: 8 }}>
              <input id="ev-copy" type="date" className="input" style={{ flex: 1, minWidth: 0 }} value={copyTo} onChange={(e) => setCopyTo(e.target.value)} />
              <Button variant="secondary" disabled={!copyTo} onClick={copy}>Copy</Button>
            </div>
          </Field>
        )}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

/* ================= Task ================= */
function TaskPanel({ id, onClose, open }: { id: string; onClose: () => void; open: boolean }) {
  const task = useData((s) => s.tasks[id]);
  const tasks = useTasks();
  const entries = useEntries();
  const events = useEvents();
  const save = useData((s) => s.save);
  const remove = useData((s) => s.remove);
  const restore = useData((s) => s.restore);
  const toggle = useData((s) => s.toggleTask);
  const start = useData((s) => s.startTimer);
  const stop = useData((s) => s.stopTimer);
  const active = useActiveEntry();
  const toast = useUI((s) => s.toast);
  const [step, setStep] = useState('');
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  useEffect(() => { setTitle(task?.title ?? ''); setNotes(task?.notes ?? ''); }, [id]);
  if (!task) return null;

  const subs = tasks.filter((t) => t.parent_id === id).sort((a, b) => a.position - b.position);
  const tracked = taskTrackedMs(id, tasks, entries);
  const log = entries.filter((e) => e.task_id === id || subs.some((s) => s.id === e.task_id)).slice(0, 12);
  const due = task.due_at ? new Date(task.due_at) : null;
  const hasTime = !!due && !dateOnly(task.due_at);
  const commit = (p: Parameters<typeof save<'tasks'>>[1]) => save('tasks', { id, ...p });
  const tags = Array.from(new Set(['Study', 'Work', 'Personal', ...tasks.map((t) => t.tag).filter(Boolean) as string[]]));

  const addStep = () => {
    const t = step.trim();
    if (!t) return;
    save('tasks', { title: t, parent_id: id, tag: task.tag, due_at: task.due_at });
    setStep('');
  };
  const split = () => {
    const est = task.estimate_minutes ?? 0;
    const n = Math.max(2, Math.round(est / 25));
    for (let i = 1; i <= n; i++) save('tasks', { title: `${task.title} · part ${i} of ${n}`, parent_id: id, estimate_minutes: Math.round(est / n), tag: task.tag, due_at: task.due_at, position: Date.now() + i });
    toast(`Split into ${n} steps`, { icon: 'check' });
  };
  const scheduleIt = () => {
    const need = (task.estimate_minutes ?? 30);
    const now = new Date();
    const dayEnd = new Date(now); dayEnd.setHours(22, 0, 0, 0);
    const day = now < dayEnd ? now : addDays(startOfDay(now), 1);
    const busy = occurrences(events, startOfDay(day), addDays(startOfDay(day), 1)).filter((o) => !o.event.all_day).map((o) => ({ start: o.start, end: o.end }));
    const from = now < dayEnd ? hhmm(now) : '08:00';
    const { blocks } = planRange({ day, from, to: '22:00', tasks: [{ id, title: task.title, estimate: need }], breakMin: 0, split: false, busy, now });
    if (!blocks.length) { toast("No free stretch long enough today. Try Plan a range.", { icon: 'info' }); return; }
    const b = blocks[0];
    const ev = save('events', { title: task.title, kind: 'task', starts_at: b.start.toISOString(), ends_at: b.end.toISOString(), task_id: id, remind_minutes: 5 });
    toast(`Scheduled ${format(b.start, 'EEE HH:mm')}–${format(b.end, 'HH:mm')}`, { icon: 'check', action: { label: 'Undo', run: () => remove('events', ev.id) } });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Task" footer={<>
      <InlineDelete onConfirm={() => { remove('tasks', id); toast('Task deleted', { icon: 'undo', action: { label: 'Undo', run: () => restore('tasks', id) } }); onClose(); }} />
      <span className="spacer" />
      <Button variant="secondary" onClick={scheduleIt}>Schedule it</Button>
      <Button onClick={() => { toggle(id); onClose(); }}>{task.status === 'done' ? 'Reopen' : 'Mark done'}</Button>
    </>}>
      <Field label="Title" htmlFor="t-title">
        <input id="t-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => title.trim() && title !== task.title && commit({ title: title.trim() })} maxLength={200} />
      </Field>
      <div className="row-2">
        <Field label="Due date" htmlFor="t-due">
          <input id="t-due" type="date" className="input" value={due ? toDate(due) : ''} onChange={(e) => {
            if (!e.target.value) { commit({ due_at: null }); return; }
            commit({ due_at: combine(e.target.value, hasTime ? toTime(due!) : '23:59').toISOString() });
          }} />
        </Field>
        <Field label="Time (optional)" htmlFor="t-time">
          <input id="t-time" type="time" className="input" value={hasTime ? toTime(due!) : ''} disabled={!due} onChange={(e) => commit({ due_at: combine(toDate(due!), e.target.value || '23:59').toISOString() })} />
        </Field>
      </div>
      <Field label="Estimate">
        <div className="hstack wrap">
          {[15, 30, 45, 60, 90, 120].map((m) => <button key={m} type="button" className="chip sm" aria-pressed={task.estimate_minutes === m} onClick={() => commit({ estimate_minutes: task.estimate_minutes === m ? null : m })}>{fmtDur(m * 60_000)}</button>)}
        </div>
      </Field>
      <div className="row-2">
        <Field label="Priority">
          <Segmented<string> label="Priority" block value={String(task.priority)} onChange={(v) => commit({ priority: Number(v) as 1 | 2 | 3 })} options={[{ value: '3', label: 'Low' }, { value: '2', label: 'Normal' }, { value: '1', label: 'High' }]} />
        </Field>
        <Field label="Tag" htmlFor="t-tag">
          <input id="t-tag" className="input" list="tag-list" defaultValue={task.tag ?? ''} onBlur={(e) => commit({ tag: e.target.value.trim() || null })} maxLength={24} />
          <datalist id="tag-list">{tags.map((t) => <option key={t} value={t} />)}</datalist>
        </Field>
      </div>

      <div className="stack" style={{ gap: 8 }}>
        <div className="card-head" style={{ minHeight: 28 }}>
          <h3 style={{ fontSize: 14 }}>Steps</h3>
          <span className="sub">{subs.filter((s) => s.status === 'done').length}/{subs.length}</span>
          <span className="spacer" />
          {subs.length === 0 && (task.estimate_minutes ?? 0) >= 50 && <Button size="sm" variant="ghost" icon={<Scissors />} onClick={split}>Split into 25-min chunks</Button>}
        </div>
        <div className="subtasks">
          {subs.map((s) => {
            const running = active?.task_id === s.id;
            return (
              <div key={s.id} className={`taskline ${s.status === 'done' ? 'done' : ''}`} style={{ minHeight: 44 }}>
                <Check size="sm" checked={s.status === 'done'} label={`Toggle ${s.title}`} onChange={() => toggle(s.id)} />
                <div className="tl-main"><span className="tl-title">{s.title}</span></div>
                <span className="muted tnum" style={{ fontSize: 12 }}>{fmtDur(taskTrackedMs(s.id, tasks, entries), { zero: '' })}</span>
                {s.status !== 'done' && (
                  <button type="button" className={`tl-play ${running ? 'on' : ''}`} aria-label={running ? 'Stop' : `Start ${s.title}`} onClick={() => (running ? stop() : start({ kind: 'task', taskId: s.id, label: s.title }))}>
                    {running ? <Square /> : <Play />}
                  </button>
                )}
                <IconButton label={`Delete ${s.title}`} size="sm" tone="plain" tip={false} onClick={() => remove('tasks', s.id)}><Trash2 /></IconButton>
              </div>
            );
          })}
        </div>
        <form className="sub-add" onSubmit={(e) => { e.preventDefault(); addStep(); }}>
          <input className="input" placeholder="Add a step" value={step} onChange={(e) => setStep(e.target.value)} maxLength={200} aria-label="Add a step" />
          <IconButton label="Add step" type="submit" tip={false}><Plus /></IconButton>
        </form>
      </div>

      <Field label="Notes" htmlFor="t-notes">
        <textarea id="t-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (task.notes ?? '') && commit({ notes: notes || null })} maxLength={4000} />
      </Field>

      <div className="stack" style={{ gap: 6 }}>
        <div className="card-head" style={{ minHeight: 28 }}>
          <h3 style={{ fontSize: 14 }}>Time spent</h3>
          <span className="sub tnum">{fmtDur(tracked)}{task.estimate_minutes ? ` of ${fmtDur(task.estimate_minutes * 60_000)}` : ''}</span>
        </div>
        {log.length === 0 ? <p className="plan-note">Press play on the task or a step to start timing it.</p> : (
          <ul className="timelog">
            {log.map((e) => <li key={e.id}><span>{format(new Date(e.started_at), 'EEE d MMM, HH:mm')}</span><span className="tnum">{e.ended_at ? fmtDur(entryMs(e)) : 'running'}</span></li>)}
          </ul>
        )}
      </div>
    </Sheet>
  );
}

/* ================= Subscription ================= */
function SubPanel({ id, onClose, open }: { id?: string; onClose: () => void; open: boolean }) {
  const existing = useData((s) => (id ? s.subscriptions[id] : undefined));
  const save = useData((s) => s.save);
  const remove = useData((s) => s.remove);
  const restore = useData((s) => s.restore);
  const toast = useUI((s) => s.toast);
  const [picked, setPicked] = useState<boolean>(!!id);
  const blank = { service_key: null as string | null, name: '', plan: '', price: '', currency: 'USD', cycle: 'monthly' as Cycle, next_renewal: toDate(addDays(new Date(), 30)), trial_ends: '', status: 'active' as SubStatus, remind_days: '3', auto_renew: true, notes: '' };
  const [f, setF] = useState(() => existing ? { ...blank, ...existing, plan: existing.plan ?? '', price: String(existing.price), trial_ends: existing.trial_ends ?? '', remind_days: String(existing.remind_days), notes: existing.notes ?? '' } : blank);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const price = Number(String(f.price).replace(',', '.'));
    if (!f.name.trim()) { setErr('Name it.'); return; }
    if (!Number.isFinite(price) || price < 0) { setErr('Enter the price you pay, like 11.99.'); return; }
    if (!f.next_renewal) { setErr('Add the next renewal date.'); return; }
    save('subscriptions', {
      id, service_key: f.service_key, name: f.name.trim(), plan: f.plan.trim() || null, price: Math.round(price * 100) / 100, currency: f.currency,
      cycle: f.cycle, next_renewal: f.next_renewal, trial_ends: f.status === 'trial' && f.trial_ends ? f.trial_ends : null, status: f.status,
      remind_days: Number(f.remind_days), auto_renew: f.auto_renew, notes: f.notes.trim() || null,
    });
    toast(id ? 'Saved' : `${f.name.trim()} added. You'll hear before it renews.`, { icon: 'check' });
    onClose();
  };

  if (!picked) {
    return (
      <Sheet open={open} onClose={onClose} title="Add a subscription">
        <p className="plan-note">Pick the service. Prices are typical US prices; change them to match your bill.</p>
        <div className="preset-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))' }}>
          {PRESETS.map((p) => (
            <button key={p.key} type="button" className="preset" onClick={() => { setF({ ...blank, service_key: p.key, name: p.name, plan: p.plan, price: String(p.price), cycle: p.cycle }); setPicked(true); }}>
              <SubTile name={p.name} serviceKey={p.key} /><span className="pn">{p.name}</span><span className="pp tnum">{fmtMoney(p.price)}/{cycleLabel[p.cycle]}</span>
            </button>
          ))}
          <button type="button" className="preset custom" onClick={() => setPicked(true)}>
            <span className="tile ink"><Plus /></span><span className="pn">Something else</span><span className="pp">Any service</span>
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title={id ? f.name || 'Subscription' : `Add ${f.name || 'subscription'}`} footer={<>
      {id && <InlineDelete onConfirm={() => { remove('subscriptions', id); toast('Removed', { icon: 'undo', action: { label: 'Undo', run: () => restore('subscriptions', id) } }); onClose(); }} />}
      <span className="spacer" />
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button onClick={submit}>{id ? 'Save' : 'Add'}</Button>
    </>}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="hstack"><SubTile name={f.name || '?'} serviceKey={f.service_key} /><span className="muted">{f.service_key ? 'Preset' : 'Custom'}</span></div>
        <Field label="Name" htmlFor="s-name" error={err}><input id="s-name" className="input" value={f.name} onChange={(e) => { set('name', e.target.value); setErr(null); }} maxLength={80} /></Field>
        <Field label="Plan (optional)" htmlFor="s-plan"><input id="s-plan" className="input" value={f.plan} onChange={(e) => set('plan', e.target.value)} maxLength={60} /></Field>
        <div className="row-2">
          <Field label="Price" htmlFor="s-price"><input id="s-price" className="input" inputMode="decimal" value={f.price} onChange={(e) => { set('price', e.target.value); setErr(null); }} placeholder="11.99" /></Field>
          <Field label="Currency" htmlFor="s-cur"><select id="s-cur" className="select" value={f.currency} onChange={(e) => set('currency', e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label="Billed every">
          <Segmented<Cycle> label="Billed every" block value={f.cycle} onChange={(c) => set('cycle', c)} options={[{ value: 'weekly', label: 'Week' }, { value: 'monthly', label: 'Month' }, { value: 'quarterly', label: '3 months' }, { value: 'yearly', label: 'Year' }]} />
        </Field>
        <Field label="Status">
          <Segmented<SubStatus> label="Status" block value={f.status} onChange={(s) => set('status', s)} options={[{ value: 'active', label: 'Active' }, { value: 'trial', label: 'Trial' }, { value: 'paused', label: 'Paused' }, { value: 'cancelled', label: 'Cancelled' }]} />
        </Field>
        <div className="row-2">
          <Field label="Next renewal" htmlFor="s-next" hint={f.next_renewal ? format(parseYmd(f.next_renewal), 'EEEE d MMMM') : undefined}><input id="s-next" type="date" className="input" value={f.next_renewal} onChange={(e) => set('next_renewal', e.target.value)} /></Field>
          <Field label="Warn me" htmlFor="s-rem"><select id="s-rem" className="select" value={f.remind_days} onChange={(e) => set('remind_days', e.target.value)}><option value="0">On the day</option><option value="1">1 day before</option><option value="3">3 days before</option><option value="7">A week before</option></select></Field>
        </div>
        {f.status === 'trial' && <Field label="Trial ends" htmlFor="s-trial" hint="We'll warn you the day before."><input id="s-trial" type="date" className="input" value={f.trial_ends} onChange={(e) => set('trial_ends', e.target.value)} /></Field>}
        <label className="hstack" style={{ fontSize: 14, fontWeight: 550 }}>
          <input type="checkbox" checked={f.auto_renew} onChange={(e) => set('auto_renew', e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} /> Renews automatically
        </label>
        <Field label="Notes" htmlFor="s-notes"><textarea id="s-notes" className="textarea" value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="e.g. shared with family, paid with Visa" maxLength={1000} /></Field>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

/* ================= Plan a range ================= */
function PlannerPanel({ date, onClose, open: isOpen }: { date?: string; onClose: () => void; open: boolean }) {
  const tasks = useTasks();
  const events = useEvents();
  const save = useData((s) => s.save);
  const remove = useData((s) => s.remove);
  const toast = useUI((s) => s.toast);
  const now = new Date();
  const late = now.getHours() >= 21;
  const [day, setDay] = useState(date ?? toDate(late ? addDays(now, 1) : now));
  const [from, setFrom] = useState(late ? '09:00' : toTime(new Date(Math.ceil(now.getTime() / 900_000) * 900_000)));
  const [to, setTo] = useState(late ? '17:00' : '22:00');
  const [brk, setBrk] = useState('10');
  const [splitLong, setSplitLong] = useState(true);
  const open = tasks.filter((t) => !t.parent_id && t.status !== 'done');
  const [picked, setPicked] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    open.filter((t) => t.status === 'doing' || (t.due_at && new Date(t.due_at) <= addDays(startOfDay(now), 1))).slice(0, 6).forEach((t) => { init[t.id] = t.estimate_minutes ?? 30; });
    return init;
  });
  const dayDate = parseYmd(day);
  const busy = useMemo(() => occurrences(events, dayDate, addDays(dayDate, 1)).filter((o) => !o.event.all_day).map((o) => ({ start: o.start, end: o.end })), [events, day]);
  const order = open.filter((t) => picked[t.id] !== undefined).sort((a, b) => a.priority - b.priority || (a.due_at ?? '9').localeCompare(b.due_at ?? '9'));
  const plan = planRange({ day: dayDate, from, to, tasks: order.map((t) => ({ id: t.id, title: t.title, estimate: picked[t.id] })), breakMin: Number(brk), split: splitLong, busy, now });

  const settle = () => {
    const ids = plan.blocks.map((b) => save('events', { title: b.part ? `${b.title} (${b.part})` : b.title, kind: 'task', starts_at: b.start.toISOString(), ends_at: b.end.toISOString(), task_id: b.taskId, remind_minutes: 5 }).id);
    toast(`Settled ${ids.length} block${ids.length === 1 ? '' : 's'} on ${format(dayDate, 'EEE d MMM')}`, { icon: 'check', action: { label: 'Undo', run: () => ids.forEach((i) => remove('events', i)) } });
    onClose();
  };

  return (
    <Sheet open={isOpen} onClose={onClose} title="Plan a range" footer={<>
      <span className="plan-note">{plan.freeMinutes ? `${fmtDur(plan.freeMinutes * 60_000)} free in this range` : 'No free time in this range'}</span>
      <span className="spacer" />
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button onClick={settle} disabled={!plan.blocks.length}>Settle it</Button>
    </>}>
      <p className="plan-note">Pick a stretch of time and the tasks to fit in. Spindwin works around what's already on your calendar.</p>
      <Field label="Day" htmlFor="pl-day"><input id="pl-day" type="date" className="input" value={day} onChange={(e) => setDay(e.target.value)} /></Field>
      <div className="row-2">
        <Field label="From" htmlFor="pl-from"><input id="pl-from" type="time" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To" htmlFor="pl-to"><input id="pl-to" type="time" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <Field label="Break between blocks">
        <Segmented<string> label="Break" block value={brk} onChange={setBrk} options={[{ value: '0', label: 'None' }, { value: '5', label: '5m' }, { value: '10', label: '10m' }, { value: '15', label: '15m' }]} />
      </Field>
      <label className="hstack" style={{ fontSize: 14, fontWeight: 550 }}>
        <input type="checkbox" checked={splitLong} onChange={(e) => setSplitLong(e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} /> Split long tasks around busy times
      </label>

      <div className="stack" style={{ gap: 8 }}>
        <h3 style={{ fontSize: 14 }}>Tasks to fit in</h3>
        {open.length === 0 && <p className="plan-note">No open tasks yet. Add some on the Tasks page or with the settle bar on Today.</p>}
        <div className="plan-list">
          {open.slice(0, 30).map((t) => {
            const on = picked[t.id] !== undefined;
            return (
              <div key={t.id} className="plan-task">
                <Check size="sm" checked={on} label={`Include ${t.title}`} onChange={() => setPicked((p) => { const n = { ...p }; if (on) delete n[t.id]; else n[t.id] = t.estimate_minutes ?? 30; return n; })} />
                <span className="t">{t.title}</span>
                {on && (
                  <select className="select est" value={picked[t.id]} onChange={(e) => setPicked((p) => ({ ...p, [t.id]: Number(e.target.value) }))} aria-label={`Minutes for ${t.title}`}>
                    {[15, 25, 30, 45, 60, 90, 120, 180].map((m) => <option key={m} value={m}>{fmtDur(m * 60_000)}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {order.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <h3 style={{ fontSize: 14 }}>The plan</h3>
          <div className="plan-blocks">
            {plan.blocks.map((b) => (
              <div key={`${b.taskId}-${b.start.toISOString()}`} className="plan-block">
                <span className="tnum">{hhmm(b.start)}–{hhmm(b.end)}</span>
                <span className="t">{b.title}{b.part ? ` (${b.part})` : ''}</span>
              </div>
            ))}
          </div>
          {plan.unplaced.length > 0 && <p className="plan-note signal">Didn't fit: {plan.unplaced.map((u) => u.title).join(', ')}. Widen the range or shorten them.</p>}
        </div>
      )}
    </Sheet>
  );
}

export function Panels() {
  const panel = useUI((s) => s.panel) as Panel | null;
  const close = useUI((s) => s.close);
  // Keep the last panel mounted briefly after closing so it can slide out.
  const [last, setLast] = useState<Panel | null>(panel);
  useEffect(() => {
    if (panel) { setLast(panel); return; }
    const t = window.setTimeout(() => setLast(null), 360);
    return () => window.clearTimeout(t);
  }, [panel]);
  const p = panel ?? last;
  if (!p) return null;
  const open = !!panel;
  switch (p.type) {
    case 'event': return <EventPanel key={`e-${p.id ?? 'new'}-${p.draft ? JSON.stringify(p.draft) : ''}`} id={p.id} draft={p.draft} on={p.on} onClose={close} open={open} />;
    case 'task': return <TaskPanel key={`t-${p.id}`} id={p.id} onClose={close} open={open} />;
    case 'sub': return <SubPanel key={`s-${p.id ?? 'new'}`} id={p.id} onClose={close} open={open} />;
    case 'planner': return <PlannerPanel key="planner" date={p.date} onClose={close} open={open} />;
  }
}
