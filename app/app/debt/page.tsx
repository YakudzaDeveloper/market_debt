"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, MoneyInput, Money, Bal, Avatar, Sheet, Banner, trustOf, openTelegramLink } from "@/components/ui";
import { CustomerPicker, CustRow, PhotoField } from "@/components/customers";
import { IList, ISplit, IX, IPlus, ICheck, ILink } from "@/components/icons";
import { addDays, addMonths, fmtDate } from "@/lib/dates";
import { fmtMoney } from "@/lib/money";

const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

type Item = { name: string; qty: number; price: number };

function Inner() {
  const { t, me, toast, errMsg, lang } = useApp();
  const sp = useSearchParams();
  const router = useRouter();
  const [cust, setCust] = useState<CustRow | null>(null);
  const [loadingC, setLoadingC] = useState(!!sp.get("c"));
  const today = todayTk();
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState("UZS");
  const [dueKey, setDueKey] = useState("7");
  const [due, setDue] = useState(addDays(today, 7));
  const [detailed, setDetailed] = useState(false);
  const [items, setItems] = useState<Item[]>([{ name: "", qty: 1, price: 0 }]);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<number | null>(null);
  const [split, setSplit] = useState(false);
  const [nParts, setNParts] = useState(3);
  const [step, setStep] = useState<"month" | "week">("month");
  const [schedule, setSchedule] = useState<{ due: string; amount: number }[]>([]);
  const [warnings, setWarnings] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { id: number; linked: boolean; amount: number; currency: string; due: string; parts: number }>(null);
  const usd = !!me?.shop?.settings?.usd;

  useEffect(() => {
    const c = Number(sp.get("c") || 0);
    if (!c) return;
    api(`/api/customers/${c}`).then((r) => {
      setCust({ ...r.customer, uzs: r.balance.UZS, usd: r.balance.USD, overdue_uzs: Number(r.overdue.sum), overdue_usd: 0, maxlate: r.overdue.maxdays, next_due: null });
    }).finally(() => setLoadingC(false));
  }, [sp]);

  const itemsTotal = useMemo(() => items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0), [items]);
  const total = detailed && itemsTotal > 0 ? itemsTotal : amount;

  // bo'lib to'lash grafigini avtomatik tuzish
  useEffect(() => {
    if (!split || !(total > 0)) return;
    const unit = currency === "USD" ? 0.01 : 1000;
    const base = Math.floor(total / nParts / unit) * unit;
    const rows = [];
    let acc = 0;
    for (let i = 0; i < nParts; i++) {
      const amt = i === nParts - 1 ? Math.round((total - acc) * 100) / 100 : base;
      acc += amt;
      rows.push({ due: step === "month" ? addMonths(due, i) : addDays(due, i * 7), amount: amt });
    }
    setSchedule(rows);
  }, [split, total, nParts, step, due, currency]);

  const pickDue = (k: string) => {
    setDueKey(k);
    if (k === "3") setDue(addDays(today, 3));
    if (k === "7") setDue(addDays(today, 7));
    if (k === "14") setDue(addDays(today, 14));
    if (k === "30") setDue(addMonths(today, 1));
  };

  const save = async (force = false) => {
    if (!cust) return;
    if (!(total > 0)) { toast(t("err.bad_amount"), true); return; }
    if (split) {
      const s = schedule.reduce((a, b) => a + b.amount, 0);
      if (Math.abs(s - total) > 0.01) { toast(t("err.schedule_sum"), true); return; }
    }
    setBusy(true);
    try {
      const r = await api("/api/debts", {
        body: {
          customerId: cust.id, amount: total, currency, due, force,
          schedule: split ? schedule : undefined,
          items: detailed ? items.filter((i) => i.name || i.price) : undefined,
          note: note || undefined,
          receiptPhotoId: photo || undefined,
        },
      });
      if (r.warnings) { setWarnings(r.warnings); return; }
      setWarnings(null);
      setDone({ id: r.id, linked: r.linked, amount: total, currency, due: split ? schedule[0].due : due, parts: split ? schedule.length : 1 });
      try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.("success"); } catch {}
    } catch (e) {
      toast(errMsg(e), true);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDone(null); setAmount(0); setItems([{ name: "", qty: 1, price: 0 }]); setNote(""); setPhoto(null); setSplit(false); setDetailed(false); pickDue("7");
  };

  if (me?.shop?.readOnly) return (<><Topbar title={t("nav.new_debt")} back /><div className="main"><Banner kind="err">{t("sub.expired_text")}</Banner></div></>);

  if (done && cust)
    return (
      <>
        <Topbar title={t("nav.new_debt")} />
        <div className="main stack center">
          <div style={{ width: 84, height: 84, borderRadius: "50%", background: "var(--pay-soft)", color: "var(--pay)", display: "flex", alignItems: "center", justifyContent: "center", margin: "20px auto 0" }}><ICheck className="" /></div>
          <h2 style={{ margin: 0 }}>{t("debt.saved")}</h2>
          <div style={{ fontSize: "1.8rem", fontWeight: 800 }} className="debt"><Money v={done.amount} cur={done.currency} /></div>
          <div className="muted">{cust.name} · {t("f.due")}: {fmtDate(done.due)}{done.parts > 1 ? ` · ${t("debt.parts_n", { n: done.parts })}` : ""}</div>
          {done.linked ? <Banner kind="ok">{t("debt.confirm_sent")}</Banner> : (
            <Banner kind="info">{t("debt.not_linked")} <Link href={`/app/customers/${cust.id}`}><ILink className="" /> {t("cust.link")}</Link></Banner>
          )}
          <div className="grid2">
            <button className="btn big" onClick={reset}><IPlus />{t("debt.again")}</button>
            <Link className="btn big primary" href={`/app/customers/${cust.id}`}>{t("c.open_card")}</Link>
          </div>
          <button className="btn ghost" onClick={() => { reset(); setCust(null); }}>{t("debt.other_customer")}</button>
        </div>
      </>
    );

  if (loadingC) return (<><Topbar title={t("nav.new_debt")} back /><Spinner /></>);

  if (!cust)
    return (
      <>
        <Topbar title={t("debt.pick_customer")} back />
        <div className="main"><CustomerPicker onPick={(c) => setCust(c)} /></div>
      </>
    );

  const trust = trustOf(cust);
  return (
    <>
      <Topbar title={t("nav.new_debt")} back />
      <div className="main stack">
        <button className="card row" style={{ textAlign: "left", cursor: "pointer", width: "100%" }} onClick={() => !sp.get("c") && setCust(null)}>
          <Avatar name={cust.name} photoId={cust.photo_id} trust={trust} />
          <div className="grow">
            <div className="bold ellipsis">{cust.name}</div>
            <div className="small muted">{t("cust.balance")}: <Bal uzs={cust.uzs} usd={cust.usd} className="bold" /></div>
          </div>
          {!sp.get("c") && <span className="small" style={{ color: "var(--brand)" }}>{t("c.change")}</span>}
        </button>
        {trust === "red" && <Banner kind="err">{t("warn.red")}</Banner>}
        {Number(cust.maxlate) > 0 && <Banner kind="warn">{t("warn.overdue_short", { days: cust.maxlate })}</Banner>}

        {usd && (
          <div className="seg">
            <button className={currency === "UZS" ? "on" : ""} onClick={() => setCurrency("UZS")}>{t("cur.uzs")}</button>
            <button className={currency === "USD" ? "on" : ""} onClick={() => setCurrency("USD")}>$ USD</button>
          </div>
        )}

        {!detailed ? (
          <label className="f">{t("f.amount")}<MoneyInput value={amount} onChange={setAmount} cur={currency} autoFocus /></label>
        ) : (
          <div className="card stack s8">
            <h3 style={{ margin: 0 }}>{t("debt.items")}</h3>
            {items.map((it, i) => (
              <div key={i} className="stack s8" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
                <div className="row">
                  <input className="input grow" placeholder={t("debt.item_name")} value={it.name} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  {items.length > 1 && <button className="iconbtn" onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label="remove"><IX /></button>}
                </div>
                <div className="row">
                  <input className="input" style={{ width: 90 }} inputMode="decimal" value={it.qty || ""} placeholder={t("debt.qty")} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value.replace(",", ".")) || 0 } : x)))} />
                  <span className="faint">×</span>
                  <div className="grow"><SmallMoney value={it.price} cur={currency} onChange={(n) => setItems(items.map((x, j) => (j === i ? { ...x, price: n } : x)))} /></div>
                </div>
                <div className="small muted" style={{ textAlign: "right" }}>= <Money v={(it.qty || 0) * (it.price || 0)} cur={currency} /></div>
              </div>
            ))}
            <button className="btn" onClick={() => setItems([...items, { name: "", qty: 1, price: 0 }])}><IPlus />{t("debt.add_item")}</button>
            <div className="row between" style={{ fontSize: "1.2rem" }}><b>{t("c.total")}</b><b className="debt"><Money v={itemsTotal} cur={currency} /></b></div>
          </div>
        )}

        <div className="stack s8">
          <span className="small bold muted">{split ? t("debt.first_due") : t("f.due")}</span>
          <div className="chips">
            {[["3", t("due.3d")], ["7", t("due.1w")], ["14", t("due.2w")], ["30", t("due.1m")], ["salary", t("due.salary")], ["cal", t("due.calendar")]].map(([k, l]) => (
              <button key={k} className={"chip" + (dueKey === k ? " on" : "")} onClick={() => pickDue(k)}>{l}</button>
            ))}
          </div>
          {(dueKey === "salary" || dueKey === "cal") && (
            <input type="date" className="input" min={today} value={due} onChange={(e) => setDue(e.target.value)} autoFocus />
          )}
          <div className="small muted">📅 {fmtDate(due)}</div>
        </div>

        <div className="row wrap" style={{ gap: 8 }}>
          <button className={"chip sm" + (detailed ? " on" : "")} onClick={() => { setDetailed(!detailed); if (!detailed && amount && !itemsTotal) setItems([{ name: "", qty: 1, price: amount }]); }}><IList />{t("debt.detailed")}</button>
          <button className={"chip sm" + (split ? " on" : "")} onClick={() => setSplit(!split)}><ISplit />{t("debt.split")}</button>
        </div>

        {split && (
          <div className="card stack s8">
            <h3 style={{ margin: 0 }}>{t("debt.split")}</h3>
            <div className="row">
              <span className="grow small bold">{t("debt.parts_count")}</span>
              <div className="chips">{[2, 3, 4, 6, 12].map((n) => <button key={n} className={"chip sm" + (nParts === n ? " on" : "")} onClick={() => setNParts(n)}>{n}</button>)}</div>
            </div>
            <div className="seg">
              <button className={step === "month" ? "on" : ""} onClick={() => setStep("month")}>{t("debt.monthly")}</button>
              <button className={step === "week" ? "on" : ""} onClick={() => setStep("week")}>{t("debt.weekly")}</button>
            </div>
            {schedule.map((s, i) => (
              <div key={i} className="row">
                <span className="small bold" style={{ width: 24 }}>{i + 1}.</span>
                <input type="date" className="input" style={{ flex: 1 }} value={s.due} onChange={(e) => setSchedule(schedule.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)))} />
                <div style={{ flex: 1.2 }}><SmallMoney value={s.amount} cur={currency} onChange={(n) => setSchedule(schedule.map((x, j) => (j === i ? { ...x, amount: n } : x)))} /></div>
              </div>
            ))}
            {Math.abs(schedule.reduce((a, b) => a + b.amount, 0) - total) > 0.01 && (
              <Banner kind="warn">{t("err.schedule_sum")}: {fmtMoney(schedule.reduce((a, b) => a + b.amount, 0), currency, lang)} ≠ {fmtMoney(total, currency, lang)}</Banner>
            )}
          </div>
        )}

        {detailed && (
          <div className="card stack">
            <PhotoField id={photo} onChange={setPhoto} label={t("debt.receipt")} />
            <label className="f">{t("f.note")}<textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
          </div>
        )}

        <div className="sticky-bottom">
          <button className="btn debtb big block" disabled={busy || !(total > 0)} onClick={() => save(false)}>
            {busy ? "…" : <>{t("c.save")} · <Money v={total} cur={currency} /></>}
          </button>
        </div>
      </div>

      <Sheet open={!!warnings} onClose={() => setWarnings(null)} title={"⚠️ " + t("warn.title")}>
        <div className="stack">
          {warnings?.map((w, i) => (
            <Banner key={i} kind={w.code === "red" ? "err" : "warn"}>
              {w.code === "limit" && t("warn.limit", { limit: fmtMoney(w.limit, "UZS", lang), balance: fmtMoney(w.balance, "UZS", lang) })}
              {w.code === "overdue" && t("warn.overdue", { sum: fmtMoney(w.sum, "UZS", lang), days: w.days })}
              {w.code === "red" && t("warn.red")}
            </Banner>
          ))}
          <div className="grid2">
            <button className="btn big" onClick={() => setWarnings(null)}>{t("c.cancel")}</button>
            <button className="btn big debtb" onClick={() => save(true)} disabled={busy}>{t("warn.anyway")}</button>
          </div>
        </div>
      </Sheet>
    </>
  );
}

function SmallMoney({ value, onChange, cur }: { value: number; onChange: (n: number) => void; cur: string }) {
  return (
    <div className="money-input" style={{ fontSize: 15 }}>
      <SmallInner value={value} onChange={onChange} cur={cur} />
    </div>
  );
}
function SmallInner({ value, onChange, cur }: { value: number; onChange: (n: number) => void; cur: string }) {
  const [txt, setTxt] = useState(value ? String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "");
  useEffect(() => {
    const n = Number(txt.replace(/\s/g, "")) || 0;
    if (n !== value) setTxt(value ? String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input className="input" style={{ fontSize: "1.05rem", fontWeight: 700, minHeight: 52, padding: "12px 14px" }} inputMode={cur === "USD" ? "decimal" : "numeric"} value={txt} placeholder="0"
      onChange={(e) => {
        const raw = e.target.value.replace(/[^\d.]/g, "");
        const [i, f] = raw.split(".");
        const g = (i || "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
        const s = f !== undefined && cur === "USD" ? g + "." + f.slice(0, 2) : g;
        setTxt(s);
        onChange(Number((i || "") + (f !== undefined && cur === "USD" ? "." + f.slice(0, 2) : "")) || 0);
      }} />
  );
}

export default function Page() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}
