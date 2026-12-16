"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp, api, apiBlob } from "@/components/app-context";
import { Topbar, Spinner, Money, Bal, Avatar, TrustBadge, Sheet, QR, copyText, useConfirm, Banner, AuthImg, openTelegramLink, MoneyInput } from "@/components/ui";
import { IPlus, ICash, IBell, ILink, IDoc, IEdit, ITrash, IPhone, ICopy, ISend, ITelegram, IPrint, IDownload, ICheck } from "@/components/icons";
import { fmtDate, fmtDateTime, diffDays } from "@/lib/dates";
import { fmtPhone } from "@/lib/phone";
import { fmtMoney } from "@/lib/money";

const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, me, toast, errMsg, lang } = useApp();
  const router = useRouter();
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState<"history" | "debts" | "payments">("history");
  const [sheet, setSheet] = useState<null | "remind" | "link" | "akt" | "trust">(null);
  const [editDebt, setEditDebt] = useState<any>(null);
  const [confirmEl, ask] = useConfirm();
  const load = useCallback(() => api(`/api/customers/${id}`).then(setD).catch((e) => toast(errMsg(e), true)), [id, toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  if (!d) return (<><Topbar title="" back="/app/customers" /><Spinner /></>);
  const c = d.customer;
  const perms = me?.member?.perms;
  const owner = me?.member?.role === "owner";
  const ro = me?.shop?.readOnly;
  const hasDebt = d.balance.UZS > 0 || d.balance.USD > 0;
  const today = todayTk();

  const delCustomer = async () => {
    if (!(await ask(t("cust.del_q", { name: c.name }), { danger: true, ok: t("c.delete") }))) return;
    try { await api(`/api/customers/${id}`, { method: "DELETE" }); toast(t("c.deleted")); router.replace("/app/customers"); } catch (e) { toast(errMsg(e), true); }
  };
  const delDebt = async (debt: any) => {
    if (!(await ask(t("debt.del_q", { amount: fmtMoney(Number(debt.amount), debt.currency, lang) }), { danger: true, ok: t("c.delete") }))) return;
    try { await api(`/api/debts/${debt.id}`, { method: "DELETE" }); toast(t("c.deleted")); load(); } catch (e) { toast(errMsg(e), true); }
  };
  const delPay = async (p: any) => {
    if (!(await ask(t("pay.del_q", { amount: fmtMoney(Number(p.amount), p.currency, lang) }), { danger: true, ok: t("c.delete") }))) return;
    try { await api(`/api/payments/${p.id}`, { method: "DELETE" }); toast(t("c.deleted")); load(); } catch (e) { toast(errMsg(e), true); }
  };
  const resend = async (debt: any) => {
    try { const r = await api(`/api/debts/${debt.id}/resend`, { body: {} }); toast(r.error ? errMsg({ code: r.error }) : t("debt.confirm_sent"), !!r.error); load(); } catch (e) { toast(errMsg(e), true); }
  };

  // tarix (vaqt bo'yicha)
  const events = [
    ...d.debts.map((x: any) => ({ kind: "debt", at: x.given_at, x })),
    ...d.payments.map((x: any) => ({ kind: "pay", at: x.paid_at, x })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at));

  const debtCard = (x: any) => {
    const parts = x.parts as any[];
    const paid = parts.reduce((s, p) => s + Number(p.paid), 0);
    const rest = Number(x.amount) - paid;
    return (
      <div className="card" key={"d" + x.id}>
        <div className="row between">
          <div>
            <div className="tiny faint">{fmtDateTime(x.given_at)} · {x.author || ""}</div>
            <div className="bold" style={{ fontSize: "1.25rem" }}><span className="debt">−</span> <Money v={x.amount} cur={x.currency} /></div>
          </div>
          <ConfirmBadge s={x.confirm_status} />
        </div>
        {Array.isArray(x.items) && x.items.length > 0 && (
          <div className="mt8 small">
            {x.items.map((it: any, i: number) => (
              <div key={i} className="row between"><span className="ellipsis">{it.name} × {it.qty}</span><Money v={it.qty * it.price} cur={x.currency} className="muted" /></div>
            ))}
          </div>
        )}
        {x.note && <div className="small muted mt8">📝 {x.note}</div>}
        {x.receipt_photo_id && <div className="mt8" style={{ maxWidth: 220, borderRadius: 12, overflow: "hidden" }}><AuthImg id={x.receipt_photo_id} style={{ width: "100%", display: "block" }} /></div>}
        <div className="stack s8 mt12">
          {parts.map((p) => {
            const prest = Number(p.amount) - Number(p.paid);
            const late = prest > 0 ? diffDays(p.due, today) : 0;
            return (
              <div key={p.id}>
                <div className="row between small">
                  <span>{parts.length > 1 ? `${p.seq}. ` : ""}{t("f.due")}: <b>{fmtDate(p.due)}</b></span>
                  <span>
                    {prest <= 0 ? <span className="badge green"><ICheck className="" />{t("c.paid")}</span> : late > 0 ? <span className="badge red">{t("c.days_late", { n: late })}</span> : late === 0 ? <span className="badge yellow">{t("c.due_today")}</span> : null}
                  </span>
                </div>
                <div className="row mt8" style={{ gap: 8 }}>
                  <div className="progress grow"><div style={{ width: `${Math.min(100, (Number(p.paid) / Number(p.amount)) * 100)}%` }} /></div>
                  <span className="tiny num"><Money v={p.paid} cur={x.currency} /> / <Money v={p.amount} cur={x.currency} /></span>
                </div>
              </div>
            );
          })}
        </div>
        {rest > 0 && <div className="mt8 small">{t("debt.rest")}: <Money v={rest} cur={x.currency} className="bold debt" /></div>}
        {!ro && (
          <div className="row wrap mt12" style={{ gap: 8 }}>
            {c.linked && x.confirm_status !== "confirmed" && <button className="btn sm" onClick={() => resend(x)}><ISend />{t("debt.resend")}</button>}
            {perms?.edit && <button className="btn sm" onClick={() => setEditDebt(x)}><IEdit />{t("c.edit")}</button>}
            {perms?.delete && <button className="btn sm danger" onClick={() => delDebt(x)}><ITrash />{t("c.delete")}</button>}
          </div>
        )}
      </div>
    );
  };
  const payCard = (x: any) => (
    <div className="card" key={"p" + x.id}>
      <div className="row between">
        <div>
          <div className="tiny faint">{fmtDateTime(x.paid_at)} · {x.author || ""}</div>
          <div className="bold pay" style={{ fontSize: "1.25rem" }}>+ <Money v={x.amount} cur={x.currency} /></div>
        </div>
        <span className="badge blue">{t("method." + x.method)}</span>
      </div>
      {x.allocs?.length > 0 && (
        <div className="small muted mt8">
          {x.allocs.map((a: any, i: number) => <div key={i}>→ {t("pay.to_debt", { date: fmtDate(a.due) })}: <Money v={a.amount} cur={x.currency} /></div>)}
        </div>
      )}
      {x.note && <div className="small muted mt8">📝 {x.note}</div>}
      {!ro && perms?.delete && <div className="mt12"><button className="btn sm danger" onClick={() => delPay(x)}><ITrash />{t("c.delete")}</button></div>}
    </div>
  );

  return (
    <>
      <Topbar title={c.name} back="/app/customers" />
      <div className="main stack">
        <div className="card">
          <div className="row">
            <Avatar name={c.name} photoId={c.photo_id} size={64} />
            <div className="grow">
              <div className="bold" style={{ fontSize: "1.2rem" }}>{c.name}</div>
              <div className="row wrap mt8" style={{ gap: 6 }}>
                <button className="badge-btn" style={{ border: 0, background: "none", padding: 0, cursor: owner ? "pointer" : "default" }} onClick={() => owner && !ro && setSheet("trust")}>
                  <TrustBadge trust={c.trust} />
                </button>
                {c.linked ? <span className="badge blue"><ITelegram className="" />{t("cust.linked")}</span> : <span className="badge gray">{t("cust.not_linked")}</span>}
              </div>
            </div>
          </div>
          <div className="mt12 small stack s8">
            {c.phone && <div className="row between"><span>📞 {fmtPhone(c.phone)}</span><a className="btn sm payb" href={`tel:+${c.phone}`}><IPhone />{t("c.call")}</a></div>}
            {(c.village || c.landmark) && <div>📍 {[c.village, c.landmark].filter(Boolean).join(", ")}</div>}
            {c.credit_limit && <div>💳 {t("f.limit")}: <Money v={c.credit_limit} /></div>}
            {c.note && <div className="muted">📝 {c.note}</div>}
          </div>
        </div>

        <div className={"tile " + (d.overdue.n > 0 ? "red" : hasDebt ? "" : "green")}>
          <div className="lbl">{t("cust.balance")}</div>
          <div className="val"><Bal uzs={d.balance.UZS} usd={d.balance.USD} /></div>
          {d.overdue.n > 0 && <div className="sub debt bold">{t("cust.overdue_info", { amount: fmtMoney(Number(d.overdue.sum), "UZS", lang), days: d.overdue.maxdays })}</div>}
          {!hasDebt && <div className="sub">{t("c.no_debt")}</div>}
        </div>

        <div className="actions">
          {!ro && <Link href={`/app/debt?c=${c.id}`} className="actbtn debt"><IPlus />{t("nav.new_debt")}</Link>}
          {!ro && perms?.payments && hasDebt && <Link href={`/app/pay?c=${c.id}`} className="actbtn pay"><ICash />{t("nav.pay")}</Link>}
          {hasDebt && <button className="actbtn brand" onClick={() => setSheet("remind")}><IBell />{t("cust.remind")}</button>}
          <button className="actbtn" onClick={() => setSheet("link")}><ILink />{t("cust.link")}</button>
          <button className="actbtn" onClick={() => setSheet("akt")}><IDoc />{t("cust.akt")}</button>
          {!ro && perms?.customers && <Link href={`/app/customers/new?id=${c.id}`} className="actbtn"><IEdit />{t("c.edit")}</Link>}
          {!ro && perms?.delete && <button className="actbtn" onClick={delCustomer} style={{ color: "var(--debt)" }}><ITrash />{t("c.delete")}</button>}
        </div>

        <div className="tabs">
          <button className={tab === "history" ? "on" : ""} onClick={() => setTab("history")}>{t("cust.history")}</button>
          <button className={tab === "debts" ? "on" : ""} onClick={() => setTab("debts")}>{t("cust.debts")} ({d.debts.length})</button>
          <button className={tab === "payments" ? "on" : ""} onClick={() => setTab("payments")}>{t("cust.payments")} ({d.payments.length})</button>
        </div>
        {tab === "history" && (events.length ? events.map((e) => (e.kind === "debt" ? debtCard(e.x) : payCard(e.x))) : <div className="empty">{t("cust.no_history")}</div>)}
        {tab === "debts" && (d.debts.length ? d.debts.map(debtCard) : <div className="empty">{t("cust.no_history")}</div>)}
        {tab === "payments" && (d.payments.length ? d.payments.map(payCard) : <div className="empty">{t("cust.no_history")}</div>)}
      </div>

      <Sheet open={sheet === "remind"} onClose={() => setSheet(null)} title={t("cust.remind")}><RemindSheet id={c.id} onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "link"} onClose={() => setSheet(null)} title={t("cust.link")}><LinkSheet id={c.id} linked={c.linked} /></Sheet>
      <Sheet open={sheet === "akt"} onClose={() => setSheet(null)} title={t("cust.akt")}><AktSheet id={c.id} linked={c.linked} /></Sheet>
      <Sheet open={sheet === "trust"} onClose={() => setSheet(null)} title={t("trust.title")}>
        <div className="stack">
          <p className="small muted" style={{ margin: 0 }}>{t("trust.hint")}</p>
          {[null, "green", "yellow", "red"].map((v) => (
            <button key={String(v)} className={"btn block " + (c.trust_manual === v ? "primary" : "")} onClick={async () => {
              await api(`/api/customers/${c.id}/trust`, { body: { trust: v } });
              setSheet(null); load();
            }}>
              {v ? <>● {t("trust." + v)} — {t("trust." + v + "_d")}</> : <>⟳ {t("trust.auto")} ({t("trust." + c.trust_auto)})</>}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={!!editDebt} onClose={() => setEditDebt(null)} title={t("debt.edit")}>
        {editDebt && <EditDebt debt={editDebt} onDone={() => { setEditDebt(null); load(); }} />}
      </Sheet>
      {confirmEl}
    </>
  );
}

function ConfirmBadge({ s }: { s: string }) {
  const { t } = useApp();
  if (s === "confirmed") return <span className="badge green">✅ {t("confirm.confirmed")}</span>;
  if (s === "pending") return <span className="badge yellow">⏳ {t("confirm.pending")}</span>;
  if (s === "disputed") return <span className="badge red">❌ {t("confirm.disputed")}</span>;
  return null;
}

function RemindSheet({ id, onDone }: { id: number; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [r, setR] = useState<any>(null);
  useEffect(() => { api(`/api/customers/${id}/remind`).then(setR); }, [id]);
  if (!r) return <Spinner />;
  return (
    <div className="stack">
      <div className="card flat" style={{ whiteSpace: "pre-wrap", background: "var(--surface-2)" }}>{r.text}</div>
      {r.linked && (
        <button className="btn primary big block" onClick={async () => {
          try { const x = await api(`/api/customers/${id}/remind`, { body: {} }); if (x.error) toast(errMsg({ code: x.error }), true); else { toast(t("remind.sent")); onDone(); } } catch (e) { toast(errMsg(e), true); }
        }}><ITelegram />{t("remind.send_bot")}</button>
      )}
      <div className="grid2">
        <button className="btn" onClick={async () => { await copyText(r.text); toast(t("c.copied")); }}><ICopy />{t("c.copy")}</button>
        {r.phone ? <a className="btn" href={`sms:+${r.phone}?body=${encodeURIComponent(r.text)}`}>💬 SMS</a> : <span />}
      </div>
      {!r.linked && <div className="small muted">{t("remind.not_linked_hint")}</div>}
    </div>
  );
}

function LinkSheet({ id, linked }: { id: number; linked: boolean }) {
  const { t, toast } = useApp();
  const [r, setR] = useState<any>(null);
  useEffect(() => { api(`/api/customers/${id}/link`).then(setR); }, [id]);
  if (!r) return <Spinner />;
  const msg = t("link.share_text", { shop: r.shop });
  return (
    <div className="stack center">
      {linked && <Banner kind="ok">{t("link.already")}</Banner>}
      <p className="muted" style={{ margin: 0 }}>{t("link.hint")}</p>
      <div><QR text={r.url} /></div>
      <div className="small" style={{ wordBreak: "break-all" }}>{r.url}</div>
      <div className="grid2">
        <button className="btn" onClick={async () => { await copyText(r.url); toast(t("c.copied")); }}><ICopy />{t("c.copy")}</button>
        <button className="btn primary" onClick={() => openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(r.url)}&text=${encodeURIComponent(msg)}`)}><ISend />{t("c.share")}</button>
      </div>
    </div>
  );
}

function AktSheet({ id, linked }: { id: number; linked: boolean }) {
  const { t, toast, errMsg, lang } = useApp();
  const [busy, setBusy] = useState("");
  const send = async (to: string) => {
    setBusy(to);
    try { const r = await api(`/api/customers/${id}/akt`, { body: { to } }); r.error ? toast(errMsg({ code: r.error }), true) : toast(t("akt.sent")); } catch (e) { toast(errMsg(e), true); } finally { setBusy(""); }
  };
  return (
    <div className="stack">
      <p className="small muted" style={{ margin: 0 }}>{t("akt.hint")}</p>
      <Link className="btn block big" href={`/app/customers/${id}/akt`}><IPrint />{t("akt.print")}</Link>
      <button className="btn block big" disabled={!!busy} onClick={async () => {
        setBusy("pdf");
        try {
          const b = await apiBlob(`/api/customers/${id}/akt?format=pdf&lang=${lang}`);
          const url = URL.createObjectURL(b);
          const a = document.createElement("a"); a.href = url; a.download = `akt-sverka-${id}.pdf`; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        } catch (e) { toast(errMsg(e), true); } finally { setBusy(""); }
      }}><IDownload />{t("akt.pdf")}</button>
      <button className="btn block big" disabled={!!busy} onClick={() => send("me")}><ITelegram />{busy === "me" ? "…" : t("akt.to_me")}</button>
      {linked && <button className="btn block big primary" disabled={!!busy} onClick={() => send("customer")}><ISend />{busy === "customer" ? "…" : t("akt.to_customer")}</button>}
    </div>
  );
}

function EditDebt({ debt, onDone }: { debt: any; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [note, setNote] = useState(debt.note || "");
  const [parts, setParts] = useState<any[]>(debt.parts.map((p: any) => ({ ...p, amount: Number(p.amount) })));
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack">
      {parts.map((p, i) => (
        <div key={p.id} className="card flat stack s8">
          {parts.length > 1 && <b>{p.seq}-{t("debt.part")}</b>}
          <label className="f">{t("f.amount")}<MoneyInput value={p.amount} cur={debt.currency} onChange={(n) => setParts(parts.map((x, j) => (j === i ? { ...x, amount: n } : x)))} /></label>
          {Number(p.paid) > 0 && <div className="tiny muted">{t("c.paid")}: <Money v={p.paid} cur={debt.currency} /></div>}
          <label className="f">{t("f.due")}<input type="date" className="input" value={p.due} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)))} /></label>
        </div>
      ))}
      <label className="f">{t("f.note")}<textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button className="btn primary big block" disabled={busy} onClick={async () => {
        setBusy(true);
        try { await api(`/api/debts/${debt.id}`, { method: "PATCH", body: { note, parts: parts.map((p) => ({ id: p.id, due: p.due, amount: p.amount })) } }); toast(t("c.saved")); onDone(); }
        catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
      }}>{t("c.save")}</button>
    </div>
  );
}
