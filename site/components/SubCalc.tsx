'use client';
import { useEffect, useId, useMemo, useState } from 'react';

type Cycle = 'week' | 'month' | 'quarter' | 'year';
type Sub = { id: string; name: string; price: number; cycle: Cycle };

const PER_MONTH: Record<Cycle, number> = { week: 52 / 12, month: 1, quarter: 1 / 3, year: 1 / 12 };
const CYCLE_LABEL: Record<Cycle, string> = { week: 'week', month: 'month', quarter: '3 months', year: 'year' };
const KEY = 'spindwin:tool-subs';
const IDEAS = ['Netflix', 'Spotify', 'YouTube Premium', 'Disney+', 'iCloud', 'Google One', 'ChatGPT', 'Xbox Game Pass', 'Gym', 'Amazon Prime'];
const CURRENCIES = ['$', '€', '£', 'RWF', 'KSh', '₦', 'R', '₹'];

const uid = () => Math.random().toString(36).slice(2, 9);

export function SubCalc() {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [cur, setCur] = useState('$');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [cycle, setCycle] = useState<Cycle>('month');
  const [err, setErr] = useState<{ field: 'name' | 'price'; msg: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const ids = useId();

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.subs)) { setSubs(s.subs); if (typeof s.cur === 'string') setCur(s.cur); }
    } catch { /* fresh start */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify({ subs, cur })); }, [subs, cur, loaded]);

  const fmt = (n: number) => {
    const big = cur.length > 1;
    const v = n.toLocaleString(undefined, { minimumFractionDigits: big ? 0 : 2, maximumFractionDigits: big ? 0 : 2 });
    return big ? `${v} ${cur}` : `${cur}${v}`;
  };

  const totals = useMemo(() => {
    const month = subs.reduce((t, s) => t + s.price * PER_MONTH[s.cycle], 0);
    const sorted = [...subs].sort((a, b) => b.price * PER_MONTH[b.cycle] - a.price * PER_MONTH[a.cycle]);
    return { month, year: month * 12, day: (month * 12) / 365, top: sorted };
  }, [subs]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(price.replace(',', '.'));
    if (!name.trim()) { setErr({ field: 'name', msg: 'Give it a name, like “Netflix”.' }); return document.getElementById(`${ids}-name`)?.focus(); }
    if (!Number.isFinite(p) || p <= 0) { setErr({ field: 'price', msg: 'Enter what you pay, like 9.99.' }); return document.getElementById(`${ids}-price`)?.focus(); }
    if (subs.length >= 60) return setErr({ field: 'name', msg: 'That’s a lot of subscriptions. Remove a few first.' });
    setSubs((s) => [...s, { id: uid(), name: name.trim().slice(0, 40), price: Math.round(p * 100) / 100, cycle }]);
    setName(''); setPrice(''); setErr(null);
    document.getElementById(`${ids}-name`)?.focus();
  };

  const max = totals.top[0] ? totals.top[0].price * PER_MONTH[totals.top[0].cycle] : 1;

  return (
    <div className="tool">
      <form className="tool-card sc-form" onSubmit={add} noValidate>
        <div className="sc-row">
          <label className="fld fld-grow">
            <span>Subscription</span>
            <input id={`${ids}-name`} className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="Netflix" aria-invalid={err?.field === 'name' || undefined} aria-describedby={err?.field === 'name' ? `${ids}-err` : undefined} list={`${ids}-ideas`} autoComplete="off" maxLength={40} />
            <datalist id={`${ids}-ideas`}>{IDEAS.map((i) => <option key={i} value={i} />)}</datalist>
          </label>
          <label className="fld fld-price">
            <span>Price</span>
            <span className="inp-money">
              <select aria-label="Currency" value={cur} onChange={(e) => setCur(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
              <input id={`${ids}-price`} aria-invalid={err?.field === 'price' || undefined} aria-describedby={err?.field === 'price' ? `${ids}-err` : undefined} className="inp tnum" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="9.99" maxLength={12} />
            </span>
          </label>
          <label className="fld">
            <span>Billed every</span>
            <select className="inp" value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}>
              {(Object.keys(CYCLE_LABEL) as Cycle[]).map((c) => <option key={c} value={c}>{CYCLE_LABEL[c]}</option>)}
            </select>
          </label>
          <button className="btn btn-ink sc-add" type="submit">Add</button>
        </div>
        {err && <p id={`${ids}-err`} className="tool-err" role="alert">{err.msg}</p>}
      </form>

      <section className="sc-out">
        <div className="sc-totals" role="status">
          <div className="stat stat-main"><span>Per year</span><b className="tnum">{fmt(totals.year)}</b></div>
          <div className="stat"><span>Per month</span><b className="tnum">{fmt(totals.month)}</b></div>
          <div className="stat"><span>Per day</span><b className="tnum">{fmt(totals.day)}</b></div>
        </div>

        {subs.length === 0 ? (
          <p className="tool-empty">Add your first subscription above. Start with the ones you pay for by card every month; they’re the easiest to forget.</p>
        ) : (
          <>
            <ul className="sc-list">
              {totals.top.map((s) => {
                const m = s.price * PER_MONTH[s.cycle];
                return (
                  <li key={s.id}>
                    <div className="sc-name">
                      <b>{s.name}</b>
                      <small className="tnum">{fmt(s.price)} / {CYCLE_LABEL[s.cycle]}</small>
                    </div>
                    <span className="sc-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, (m / max) * 100)}%` }} /></span>
                    <span className="sc-year tnum">{fmt(m * 12)}<small>/yr</small></span>
                    <button type="button" className="sc-del" aria-label={`Remove ${s.name}`} onClick={() => setSubs((x) => x.filter((y) => y.id !== s.id))}>×</button>
                  </li>
                );
              })}
            </ul>
            <p className="sc-insight">
              {totals.top.length > 1
                ? <>Cancelling <b>{totals.top[0].name}</b> alone would save you <b className="tnum">{fmt(max * 12)}</b> a year.</>
                : <>That’s <b className="tnum">{fmt(max * 12)}</b> a year for one subscription. Still using it?</>}
            </p>
            <div className="tool-actions">
              <button type="button" className="btn btn-line" onClick={() => window.print()}>Print or save as PDF</button>
              <button type="button" className="btn-text" onClick={() => setSubs([])}>Clear all</button>
            </div>
          </>
        )}
        <p className="tool-note">Your list stays in this browser. Nothing is sent to us.</p>
      </section>
    </div>
  );
}
