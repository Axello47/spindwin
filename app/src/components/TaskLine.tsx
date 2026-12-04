import { ChevronRight, Play, Square } from 'lucide-react';
import { useRef } from 'react';
import { settleRow } from '../lib/motion';
import { fmtDayRel, fmtDur } from '../lib/time';
import type { Task } from '../lib/types';
import { useActiveEntry, useData } from '../store/data';
import { useUI } from '../store/ui';
import { Check } from './ui';

/** True when the task only has a date (we store date-only due dates at 23:59 local). */
export const dateOnly = (iso: string | null) => !!iso && new Date(iso).getHours() === 23 && new Date(iso).getMinutes() === 59;

export function dueLabel(t: Task, now = new Date()): string | null {
  if (!t.due_at) return null;
  const d = new Date(t.due_at);
  const rel = fmtDayRel(d, now);
  if (dateOnly(t.due_at)) return rel === 'today' ? 'Today' : rel.charAt(0).toUpperCase() + rel.slice(1);
  return `${rel === 'today' ? 'Today' : rel} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function TaskLine({ task, tracked, subCount, subDone, showDue = true, onOpen }: {
  task: Task; tracked: number; subCount?: number; subDone?: number; showDue?: boolean; onOpen?: () => void;
}) {
  const toggle = useData((s) => s.toggleTask);
  const start = useData((s) => s.startTimer);
  const stop = useData((s) => s.stopTimer);
  const active = useActiveEntry();
  const toast = useUI((s) => s.toast);
  const rowRef = useRef<HTMLDivElement>(null);
  const running = active?.task_id === task.id;
  const done = task.status === 'done';
  const overdue = !done && task.due_at && new Date(task.due_at) < new Date() && !dateOnly(task.due_at);
  const est = task.estimate_minutes ? task.estimate_minutes * 60_000 : 0;
  const due = showDue ? dueLabel(task) : null;
  return (
    <div className={`taskline ${done ? 'done' : ''} ${running ? 'running' : ''}`} ref={rowRef} onClick={onOpen} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined}
      onKeyDown={(e) => { if (onOpen && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); onOpen(); } }}>
      <Check
        checked={done}
        label={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
        onChange={() => {
          toggle(task.id);
          settleRow(rowRef.current);
          if (!done) toast(`Settled: ${task.title}`, { icon: 'check', action: { label: 'Undo', run: () => toggle(task.id) } });
        }}
      />
      <div className="tl-main">
        <span className="tl-title">{task.title}</span>
        <span className="tl-meta">
          {task.tag && <span className="tag">{task.tag}</span>}
          {due && <span className={overdue ? 'signal' : ''}>{due}</span>}
          {subCount ? <span className="tnum">{subDone}/{subCount} steps</span> : null}
          {(tracked > 0 || est > 0) && (
            <span className="tnum">{fmtDur(tracked, { zero: '0m' })}{est ? ` / ${fmtDur(est)}` : ''}</span>
          )}
        </span>
        {est > 0 && tracked > 0 && <span className="tl-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (tracked / est) * 100)}%` }} /></span>}
      </div>
      {!done && (
        <button
          type="button"
          className={`tl-play ${running ? 'on' : ''}`}
          aria-label={running ? `Stop timer for ${task.title}` : `Start timer for ${task.title}`}
          onClick={(e) => { e.stopPropagation(); if (running) stop(); else start({ kind: 'task', taskId: task.id, label: task.title }); }}
        >
          {running ? <Square /> : <Play />}
        </button>
      )}
      {onOpen && <ChevronRight className="tl-chev" aria-hidden="true" />}
    </div>
  );
}
