"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, MoneyInput, Money, Bal, Avatar, Banner, trustOf } from "@/components/ui";
import { CustomerPicker, CustRow } from "@/components/customers";
import { ICheck } from "@/components/icons";
import { fmtDate, diffDays } from "@/lib/dates";

const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
const METHODS = ["cash", "card", "click", "payme", "transfer"];

function Inner() {
  const { t, me, toast, errMsg } = useApp();
  const sp = useSearchParams();
  const [cid, setCid] = useState<number>(Number(sp.get("c") || 0));
  const [d, setD] = useState<any>(null);
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState("UZS");
  const [method, setMethod] = useState("cash");
  const [target, setTarget] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any>(null);
  const today = todayTk();

  useEffect(() => {
    if (!cid) { setD(null); return; }
    api(`/api/customers/${cid}`).then((r) => {
      setD(r);
      if (!(r.balance.UZS > 0) && r.balance.USD > 0) setCurrency("USD");
    });
  }, [cid]);

  if (me?.shop?.readOnly) return (<><Topbar title={t("nav.pay")} back /><div className="main"><Banner kind="err">{t("sub.expired_text")}</Banner></div></>);

  if (!cid)
    return (
      <>
        <Topbar title={t("pay.pick_customer")} back />
        <div className="main"><CustomerPicker debtorsFirst onPick={(c: CustRow) => setCid(c.id)} /></div>
      </>
    );
  if (!d) return (<><Topbar title={t("nav.pay")} back /><Spinner /></>);

  const c = d.customer;
  const rest = currency === "USD" ? d.balance.USD : d.balance.UZS;
  const openDebts = d.debts
    .filter((x: any) => x.currency === currency)
    .map((x: any) => ({ ...x, rest: x.parts.reduce((s: number, p: any) => s + Number(p.amount) - Number(p.paid), 0), due: x.parts.find((p: any) => Number(p.paid) < Number(p.amount))?.due }))
    .filter((x: any) => x.rest > 0)
    .sort((a: any, b: any) => (a.due < b.due ? -1 : 1));

  if (done)
    return (
      <>
        <Topbar title={t("nav.pay")} />
        <div className="main stack center">
          <div style={{ width: 84, height: 84, borderRadius: "50%", background: "var(--pay-soft)", color: "var(--pay)", display: "flex", alignItems: "center", justifyContent: "center", margin: "20px auto 0" }}><ICheck className="" /></div>
          <h2 style={{ margin: 0 }}>{t("pay.saved")}</h2>
          <div style={{ fontSize: "1.8rem", fontWeight: 800 }} className="pay">+ <Money v={done.amount} cur={done.currency} /></div>
          <div className="card stack s8" style={{ textAlign: "left" }}>
            <b>{t("pay.allocated")}</b>
            {done.allocations.map((a: any, i: number) => {
              const debt = d.debts.find((x: any) => x.id === a.debt_id);
              return <div key={i} className="row between small"><span>→ {t("pay.debt_of", { date: debt ? fmtDate(debt.given_at) : "" })}</span><Money v={a.amount} cur={done.currency} className="bold" /></div>;
            })}
            <div className="sep" />
            <div className="row between"><span>{t("pay.remaining")}</span><Money v={done.remaining} cur={done.currency} className={"bold " + (done.remaining > 0 ? "debt" : "pay")} /></div>
          </div>
          {done.linked ? <Banner kind="ok">{t("pay.notified")}</Banner> : null}
          <div className="grid2">
            <button className="btn big" onClick={() => { setDone(null); setCid(0); setAmount(0); setNote(""); setTarget(null); }}>{t("pay.another")}</button>
            <Link className="btn big primary" href={`/app/customers/${c.id}`}>{t("c.open_card")}</Link>
          </div>
        </div>
      </>
    );

  return (
    <>
      <Topbar title={t("nav.pay")} back />
      <div className="main stack">
        <button className="card row" style={{ textAlign: "left", cursor: sp.get("c") ? "default" : "pointer", width: "100%" }} onClick={() => !sp.get("c") && setCid(0)}>
          <Avatar name={c.name} photoId={c.photo_id} trust={trustOf(c)} />
          <div className="grow">
            <div className="bold ellipsis">{c.name}</div>
            <div className="small muted">{t("cust.balance")}: <Bal uzs={d.balance.UZS} usd={d.balance.USD} className="bold debt" /></div>
          </div>
          {!sp.get("c") && <span className="small" style={{ color: "var(--brand)" }}>{t("c.change")}</span>}
        </button>
        {d.balance.USD > 0 && d.balance.UZS > 0 && (
          <div className="seg">
            <button className={currency === "UZS" ? "on" : ""} onClick={() => setCurrency("UZS")}>{t("cur.uzs")}</button>
            <button className={currency === "USD" ? "on" : ""} onClick={() => setCurrency("USD")}>$ USD</button>
          </div>
        )}
        {rest <= 0 ? <Banner kind="ok">{t("c.no_debt")}</Banner> : (
          <>
            <label className="f">{t("pay.amount")}<MoneyInput value={amount} onChange={setAmount} cur={currency} autoFocus /></label>
            <div className="row wrap" style={{ gap: 8 }}>
              <button className="chip" onClick={() => setAmount(rest)}>{t("pay.full")} · <Money v={rest} cur={currency} /></button>
              {rest > 100000 && currency === "UZS" && [100000, 200000, 500000].filter((x) => x < rest).map((x) => <button key={x} className="chip sm" onClick={() => setAmount(x)}><Money v={x} /></button>)}
            </div>
            {amount > rest + 0.001 && <Banner kind="err">{t("err.overpay")}</Banner>}
            {amount > 0 && amount <= rest && <div className="small muted">{t("pay.after")}: <Money v={rest - amount} cur={currency} className="bold" /></div>}

            <div className="stack s8">
              <span className="small bold muted">{t("f.method")}</span>
              <div className="chips">{METHODS.map((m) => <button key={m} className={"chip" + (method === m ? " on" : "")} onClick={() => setMethod(m)}>{t("method." + m)}</button>)}</div>
            </div>

            <div className="stack s8">
              <span className="small bold muted">{t("pay.which")}</span>
              <div className="list">
                <button className="li" onClick={() => setTarget(null)}>
                  <span className={"radio" + (target === null ? " on" : "")} />
                  <div className="grow"><div className="t1">{t("pay.auto")}</div><div className="t2">{t("pay.auto_hint")}</div></div>
                </button>
                {openDebts.map((x: any) => {
                  const late = diffDays(x.due, today);
                  return (
                    <button key={x.id} className="li" onClick={() => setTarget(x.id)}>
                      <span className={"radio" + (target === x.id ? " on" : "")} />
                      <div className="grow">
                        <div className="t1">{fmtDate(x.given_at)} · <Money v={x.amount} cur={x.currency} /></div>
                        <div className="t2">{t("debt.rest")}: <Money v={x.rest} cur={x.currency} className="bold" /> · {t("f.due")}: {fmtDate(x.due)} {late > 0 && <span className="debt">({t("c.days_late", { n: late })})</span>}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="f">{t("f.note")}<input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <div className="sticky-bottom">
              <button className="btn payb big block" disabled={busy || !(amount > 0) || amount > rest + 0.001} onClick={async () => {
                setBusy(true);
                try {
                  const r = await api("/api/payments", { body: { customerId: c.id, amount, currency, method, note, debtId: target } });
                  setDone({ ...r, amount, currency });
                } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
              }}>{busy ? "…" : <>{t("pay.accept")} · <Money v={amount} cur={currency} /></>}</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}
