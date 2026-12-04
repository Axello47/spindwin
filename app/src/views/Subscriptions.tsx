import { addDays, differenceInCalendarDays, format, startOfDay } from 'date-fns';
import { CalendarClock, Plus, Wallet, Receipt } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Button, CountUp, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { PRESETS, monogram } from '../lib/presets';
import { useSubs } from '../lib/selectors';
import { cycleLabel, fmtMoney, monthlyCost, nextRenewal, parseYmd } from '../lib/time';
import { useData } from '../store/data';
import { useUI } from '../store/ui';

export default function Subscriptions() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(60_000);
  const subs = useSubs();
  const save = useData((s) => s.save);
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const today = startOfDay(now);
  const rows = useMemo(() => subs
    .map((s) => ({ s, date: nextRenewal(s.next_renewal, s.cycle, s.auto_renew, now) }))
    .sort((a, b) => {
      const ra = a.s.status === 'cancelled' || a.s.status === 'paused' ? 1 : 0;
      const rb = b.s.status === 'cancelled' || b.s.status === 'paused' ? 1 : 0;
      return ra - rb || a.date.getTime() - b.date.getTime();
    }), [subs, today.getTime()]);

  const activeRows = rows.filter((r) => r.s.status === 'active' || r.s.status === 'trial');
  const byCur = new Map<string, number>();
  for (const { s } of activeRows) byCur.set(s.currency, (byCur.get(s.currency) ?? 0) + monthlyCost(s.price, s.cycle));
  const [mainCur, mainMonthly] = [...byCur.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['USD', 0];
  const next = activeRows[0];
  const strip = activeRows.filter((r) => differenceInCalendarDays(r.date, today) <= 30);

  const quickAdd = (key: string) => {
    const p = PRESETS.find((x) => x.key === key)!;
    const renew = addDays(today, 30);
    const row = save('subscriptions', { service_key: p.key, name: p.name, plan: p.plan, price: p.price, cycle: p.cycle, next_renewal: format(renew, 'yyyy-MM-dd') });
    toast(`${p.name} added. Set the real renewal date.`, { icon: 'check', action: { label: 'Edit', run: () => open({ type: 'sub', id: row.id }) } });
  };

  return (
    <div className="page subs" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">No more surprise renewals</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>Subscriptions</span></span></h1>
        </div>
        <div className="ministats" data-enter>
          <div className="ministat"><span className="ic"><Wallet /></span><div><b className="tnum"><CountUp value={mainMonthly} format={(n) => fmtMoney(n, mainCur)} /></b><span>a month{byCur.size > 1 ? ' + other currencies' : ''}</span></div></div>
          <div className="ministat"><span className="ic"><Receipt /></span><div><b className="tnum">{fmtMoney(mainMonthly * 12, mainCur)}</b><span>a year</span></div></div>
          <div className="ministat"><span className="ic"><CalendarClock /></span><div><b>{next ? next.s.name : 'Nothing due'}</b><span>{next ? `renews ${format(next.date, 'EEE d MMM')}` : 'Add one below'}</span></div></div>
        </div>
      </header>

      {subs.length > 0 && (
        <section className="card card-pad strip-card" data-enter aria-label="Next 30 days">
          <div className="card-head"><h2>Next 30 days</h2><span className="sub">{strip.length} renewal{strip.length === 1 ? '' : 's'}</span><span className="spacer" />
            <Button size="sm" icon={<Plus />} onClick={() => open({ type: 'sub' })}>Add subscription</Button>
          </div>
          <div className="strip">
            <div className="strip-line" />
            {Array.from({ length: 31 }, (_, i) => <span key={i} className={`strip-tick ${i % 7 === 0 ? 'major' : ''}`} style={{ left: `${(i / 30) * 100}%` }} />)}
            {strip.map(({ s, date }) => {
              const n = differenceInCalendarDays(date, today);
              return (
                <button key={s.id} type="button" className={`strip-mark ${n <= 3 ? 'soon' : ''}`} style={{ left: `${(n / 30) * 100}%` }} onClick={() => open({ type: 'sub', id: s.id })} aria-label={`${s.name} renews ${format(date, 'd MMM')}`}>
                  <span className="tile sm">{monogram(s.name, s.service_key)}</span>
                </button>
              );
            })}
            <div className="strip-axis"><span>Today</span><span>{format(addDays(today, 15), 'd MMM')}</span><span>{format(addDays(today, 30), 'd MMM')}</span></div>
          </div>
        </section>
      )}

      {subs.length === 0 ? (
        <section className="card card-pad" data-enter>
          <div className="card-head"><h2>What do you pay for?</h2><span className="sub">Tap the ones you have. You can fix prices and dates after.</span></div>
          <div className="preset-grid">
            {PRESETS.map((p) => (
              <button key={p.key} type="button" className="preset" onClick={() => quickAdd(p.key)}>
                <span className="tile">{p.mono}</span>
                <span className="pn">{p.name}</span>
                <span className="pp tnum">{fmtMoney(p.price)}/{cycleLabel[p.cycle]}</span>
              </button>
            ))}
            <button type="button" className="preset custom" onClick={() => open({ type: 'sub' })}>
              <span className="tile ink"><Plus /></span><span className="pn">Something else</span><span className="pp">Any service</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="card sub-list" data-enter aria-label="Your subscriptions">
          {rows.map(({ s, date }) => {
            const n = differenceInCalendarDays(date, today);
            const inactive = s.status === 'cancelled' || s.status === 'paused';
            const trialEnd = s.trial_ends ? parseYmd(s.trial_ends) : null;
            const trialDays = trialEnd ? differenceInCalendarDays(trialEnd, today) : null;
            return (
              <button key={s.id} type="button" className={`sub-row ${inactive ? 'inactive' : ''}`} onClick={() => open({ type: 'sub', id: s.id })}>
                <span className="tile">{monogram(s.name, s.service_key)}</span>
                <span className="sr-main">
                  <span className="t">{s.name}</span>
                  <span className="m">{s.plan ? `${s.plan} · ` : ''}{s.status === 'trial' ? 'Free trial' : s.status === 'active' ? (s.auto_renew ? 'Auto-renews' : 'Ends, no auto-renew') : s.status === 'paused' ? 'Paused' : 'Cancelled'}</span>
                </span>
                <span className="sr-when">
                  {inactive ? <span className="muted">—</span> : trialDays !== null && trialDays >= 0 && trialDays <= 7 ? (
                    <span className="signal">Trial ends {trialDays === 0 ? 'today' : trialDays === 1 ? 'tomorrow' : `in ${trialDays} days`}</span>
                  ) : (
                    <span className={n <= 3 ? 'signal' : ''}>{n === 0 ? 'Renews today' : n === 1 ? 'Renews tomorrow' : `In ${n} days`}</span>
                  )}
                  <span className="muted tnum">{inactive ? '' : format(date, 'EEE d MMM')}</span>
                </span>
                <span className="sr-price tnum">{fmtMoney(s.price, s.currency)}<span className="muted">/{cycleLabel[s.cycle]}</span></span>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
