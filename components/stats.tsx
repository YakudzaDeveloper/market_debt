"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp, api } from "./app-context";
import { Spinner, Money } from "./ui";
import { useCompact } from "./charts";
import { addDays, addMonths, fmtDate } from "@/lib/dates";

type Tab = "day" | "week" | "month" | "cal";

function weekStart(d: string) {
  const dow = new Date(d + "T00:00:00Z").getUTCDay();
  return addDays(d, -((dow + 6) % 7));
}
function monthEnd(first: string) {
  return addDays(addMonths(first, 1), -1);
}
function range(tab: Tab, base: string): [string, string] {
  if (tab === "day") return [base, base];
  if (tab === "week") { const s = weekStart(base); return [s, addDays(s, 6)]; }
  const f = base.slice(0, 8) + "01";
  return [f, monthEnd(f)];
}
function shift(tab: Tab, base: string, n: number) {
  if (tab === "day") return addDays(base, n);
  if (tab === "week") return addDays(base, 7 * n);
  return addMonths(base.slice(0, 8) + "01", n);
}

export function Stats() {
  const { t } = useApp();
  const [tab, setTab] = useState<Tab>("day");
  const [today, setToday] = useState<string | null>(null);
  const [base, setBase] = useState<string>("");
  const [sel, setSel] = useState<string>("");

  // bugungi sana serverdan (Toshkent vaqti) olinadi
  useEffect(() => {
    api("/api/stats").then((d: any) => { setToday(d.today); setBase(d.today); setSel(d.today); }).catch(() => {});
  }, []);
  if (!today) return <div className="card"><Spinner /></div>;

  return (
    <div className="card stack">
      <h2 style={{ margin: 0 }}>{t("stat.title")}</h2>
      <div className="seg">
        {(["day", "week", "month", "cal"] as Tab[]).map((k) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setBase(today); setSel(today); }}>{t("stat.tab_" + k)}</button>
        ))}
      </div>
      {tab === "cal" ? <Calendar today={today} base={base} setBase={setBase} sel={sel} setSel={setSel} /> : <Period tab={tab} today={today} base={base} setBase={setBase} />}
    </div>
  );
}

function Nav({ label, onPrev, onNext, onNow, canNext }: { label: string; onPrev: () => void; onNext: () => void; onNow: () => void; canNext: boolean }) {
  return (
    <div className="row between" style={{ gap: 8 }}>
      <button className="chip sm" onClick={onPrev} aria-label="‹">‹</button>
      <button className="chip sm" style={{ flex: 1, justifyContent: "center" }} onClick={onNow}>{label}</button>
      <button className="chip sm" onClick={onNext} disabled={!canNext} style={canNext ? undefined : { opacity: 0.4 }} aria-label="›">›</button>
    </div>
  );
}

function Period({ tab, today, base, setBase }: { tab: Tab; today: string; base: string; setBase: (s: string) => void }) {
  const { t, toast, errMsg } = useApp();
  const [from, to] = range(tab, base);
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    setD(null);
    api(`/api/stats?from=${from}&to=${to}`).then(setD).catch((e) => toast(errMsg(e), true));
  }, [from, to, toast, errMsg]);
  const label = tab === "month" ? `${t("month." + Number(from.slice(5, 7)))} ${from.slice(0, 4)}` : from === to ? fmtDate(from) : `${fmtDate(from)} – ${fmtDate(to)}`;
  return (
    <>
      <Nav label={label} onPrev={() => setBase(shift(tab, base, -1))} onNext={() => setBase(shift(tab, base, 1))} onNow={() => setBase(today)} canNext={to < today} />
      {!d ? <Spinner /> : (
        <>
          <div className="grid2">
            <div className="tile"><div className="lbl">{t("dash.given")}</div><div className="val"><Money v={d.given} className="debt" /></div><div className="sub">{t("c.times", { n: d.given_n })}</div></div>
            <div className="tile"><div className="lbl">{t("dash.returned")}</div><div className="val"><Money v={d.collected} className="pay" /></div><div className="sub">{t("stat.payers", { n: d.payers_n })}</div></div>
          </div>
          {Number(d.expected_uzs) > 0 && <div className="row between small"><span className="muted">{t("stat.expected")}</span><Money v={d.expected_uzs} className="bold" /></div>}
          {(Number(d.given_usd) > 0 || Number(d.collected_usd) > 0) && (
            <div className="row between small"><span className="muted">USD</span><span><Money v={d.given_usd} cur="USD" className="debt" /> / <Money v={d.collected_usd} cur="USD" className="pay" /></span></div>
          )}
          {tab !== "day" && <DayBars series={d.series} />}
          {tab === "day" && <DayDetail day={from} />}
        </>
      )}
    </>
  );
}

function DayBars({ series }: { series: { d: string; given: number; collected: number }[] }) {
  const { t } = useApp();
  const compact = useCompact();
  const max = Math.max(1, ...series.map((s) => Math.max(Number(s.given), Number(s.collected))));
  const [hover, setHover] = useState<number | null>(null);
  const h = (v: number) => Math.max(Number(v) > 0 ? 3 : 0, Math.round((Number(v) / max) * 110));
  return (
    <div>
      <div className="small bold" style={{ marginBottom: 6 }}>{t("stat.daily")}</div>
      <div className="legend"><span><i style={{ background: "var(--series-1)" }} />{t("dash.given")}</span><span><i style={{ background: "var(--series-2)" }} />{t("dash.returned")}</span></div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: series.length > 10 ? 2 : 6, height: 120, borderBottom: "1px solid var(--axis)" }}>
        {series.map((s, i) => (
          <div key={s.d} onClick={() => setHover(hover === i ? null : i)} title={fmtDate(s.d)} style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 1, height: "100%", cursor: "pointer", background: hover === i ? "var(--surface-2)" : "transparent" }}>
            <div style={{ flex: 1, height: h(s.given), background: "var(--series-1)", borderRadius: "3px 3px 0 0" }} />
            <div style={{ flex: 1, height: h(s.collected), background: "var(--series-2)", borderRadius: "3px 3px 0 0" }} />
          </div>
        ))}
      </div>
      <div className="row between tiny faint" style={{ marginTop: 4 }}><span>{series[0].d.slice(8)}</span><span>{series[series.length - 1].d.slice(8)}</span></div>
      {hover !== null && series[hover] && (
        <div className="small" style={{ marginTop: 6 }}>
          <b>{fmtDate(series[hover].d)}</b> — {t("dash.given")}: {compact(Number(series[hover].given))} · {t("dash.returned")}: {compact(Number(series[hover].collected))}
        </div>
      )}
    </div>
  );
}

function Calendar({ today, base, setBase, sel, setSel }: { today: string; base: string; setBase: (s: string) => void; sel: string; setSel: (s: string) => void }) {
  const { t, toast, errMsg } = useApp();
  const compact = useCompact();
  const first = base.slice(0, 8) + "01";
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    setD(null);
    api(`/api/stats?month=${first.slice(0, 7)}`).then(setD).catch((e) => toast(errMsg(e), true));
  }, [first, toast, errMsg]);
  const lead = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const cells = useMemo(() => [...Array(lead).fill(null), ...(d?.days || [])], [lead, d]);
  return (
    <>
      <Nav label={`${t("month." + Number(first.slice(5, 7)))} ${first.slice(0, 4)}`} onPrev={() => setBase(shift("month", base, -1))} onNext={() => setBase(shift("month", base, 1))} onNow={() => { setBase(today); setSel(today); }} canNext={true} />
      <div className="tiny faint">{t("stat.cal_hint")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, textAlign: "center" }}>
        {[1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="tiny muted bold">{t("wd." + i)}</div>)}
        {!d ? <div style={{ gridColumn: "1 / -1" }}><Spinner /></div> : cells.map((c: any, i: number) => c === null ? <div key={"e" + i} /> : (
          <button key={c.d} onClick={() => setSel(c.d)}
            style={{
              minHeight: 58, padding: "4px 2px", borderRadius: 10, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
              border: c.d === sel ? "2px solid var(--brand)" : c.d === today ? "1.5px dashed var(--brand)" : "1px solid var(--border)",
              background: c.d === sel ? "var(--surface-2)" : "var(--surface)", color: "var(--ink)",
            }}>
            <span className="small bold">{Number(c.d.slice(8))}</span>
            {Number(c.due) > 0 && <span style={{ fontSize: 10, color: "var(--debt)", fontWeight: 700 }}>●{compact(Number(c.due))}</span>}
            {Number(c.collected) > 0 && <span style={{ fontSize: 10, color: "var(--pay)", fontWeight: 700 }}>●{compact(Number(c.collected))}</span>}
          </button>
        ))}
      </div>
      {sel && <DayDetail day={sel} />}
    </>
  );
}

function DayDetail({ day }: { day: string }) {
  const { t, toast, errMsg } = useApp();
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    setD(null);
    api(`/api/stats?day=${day}`).then(setD).catch((e) => toast(errMsg(e), true));
  }, [day, toast, errMsg]);
  if (!d) return <Spinner />;
  const empty = !d.due.length && !d.pays.length && !d.debts.length;
  return (
    <div className="stack" style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
      <div className="bold">{fmtDate(day)}</div>
      {empty && <div className="small muted">{t("stat.empty_day")}</div>}
      {d.due.length > 0 && (
        <div>
          <div className="small bold" style={{ marginBottom: 4 }}>{t("stat.due_day")}</div>
          {d.due.map((r: any, i: number) => (
            <Link key={r.id + r.currency + i} href={`/app/customers/${r.id}`} className="row between" style={{ color: "inherit", minHeight: 40 }}>
              <span className="ellipsis">{r.name}</span><Money v={Number(r.rest)} cur={r.currency} className="debt" />
            </Link>
          ))}
        </div>
      )}
      {d.pays.length > 0 && (
        <div>
          <div className="small bold" style={{ marginBottom: 4 }}>{t("stat.paid_day")}</div>
          {d.pays.map((r: any) => (
            <Link key={r.id} href={`/app/customers/${r.cid}`} className="row between" style={{ color: "inherit", minHeight: 40 }}>
              <span className="ellipsis">{r.name}</span><Money v={Number(r.amount)} cur={r.currency} className="pay" />
            </Link>
          ))}
        </div>
      )}
      {d.debts.length > 0 && (
        <div>
          <div className="small bold" style={{ marginBottom: 4 }}>{t("stat.given_day")}</div>
          {d.debts.map((r: any) => (
            <Link key={r.id} href={`/app/customers/${r.cid}`} className="row between" style={{ color: "inherit", minHeight: 40 }}>
              <span className="ellipsis">{r.name}</span><Money v={Number(r.amount)} cur={r.currency} className="debt" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
