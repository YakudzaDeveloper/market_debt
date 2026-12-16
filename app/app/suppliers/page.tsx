"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Money, Sheet, MoneyInput, Empty, useConfirm } from "@/components/ui";
import { IPlus, ITruck, IPhone, ITrash } from "@/components/icons";
import { fmtDate, diffDays, addDays } from "@/lib/dates";
import { fmtPhone } from "@/lib/phone";

const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

export default function Suppliers() {
  const { t, me, toast, errMsg } = useApp();
  const [d, setD] = useState<any>(null);
  const [sheet, setSheet] = useState<null | "supplier" | "debt" | { pay: any }>(null);
  const [confirmEl, ask] = useConfirm();
  const load = useCallback(() => api("/api/suppliers").then(setD).catch((e) => toast(errMsg(e), true)), [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  const today = todayTk();
  const ro = me?.shop?.readOnly;
  if (!d) return (<><Topbar title={t("nav.suppliers")} back="/app/more" /><Spinner /></>);
  const open = d.debts.filter((x: any) => Number(x.paid) < Number(x.amount));
  const closed = d.debts.filter((x: any) => Number(x.paid) >= Number(x.amount));
  const totalUzs = open.filter((x: any) => x.currency === "UZS").reduce((s: number, x: any) => s + Number(x.amount) - Number(x.paid), 0);
  const overdue = open.filter((x: any) => x.due < today && x.currency === "UZS").reduce((s: number, x: any) => s + Number(x.amount) - Number(x.paid), 0);
  return (
    <>
      <Topbar title={t("nav.suppliers")} back="/app/more" />
      <div className="main stack">
        <p className="small muted" style={{ margin: 0 }}>{t("sup.hint")}</p>
        <div className="grid2">
          <div className="tile"><div className="lbl">{t("sup.total")}</div><div className="val"><Money v={totalUzs} /></div></div>
          <div className="tile red"><div className="lbl">{t("dash.overdue")}</div><div className="val"><Money v={overdue} /></div></div>
        </div>
        {!ro && (
          <div className="grid2">
            <button className="btn primary big" onClick={() => setSheet("debt")} disabled={!d.suppliers.length}><IPlus />{t("sup.new_debt")}</button>
            <button className="btn big" onClick={() => setSheet("supplier")}><IPlus />{t("sup.new")}</button>
          </div>
        )}
        {open.length === 0 && closed.length === 0 && <Empty icon={<ITruck />} text={t("sup.empty")} />}
        {open.length > 0 && <h3 style={{ margin: "6px 0 0" }}>{t("sup.open")}</h3>}
        {open.map((x: any) => {
          const late = diffDays(x.due, today);
          return (
            <div key={x.id} className="card">
              <div className="row between">
                <div className="grow">
                  <b>{x.supplier}</b>
                  <div className="small muted">{fmtDate(x.created_at)}{x.note ? " · " + x.note : ""}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <Money v={Number(x.amount) - Number(x.paid)} cur={x.currency} className="bold debt" />
                  <div className="tiny">{late > 0 ? <span className="debt">{t("c.days_late", { n: late })}</span> : late === 0 ? <span className="warnc">{t("c.due_today")}</span> : <span className="faint">{fmtDate(x.due)}</span>}</div>
                </div>
              </div>
              {Number(x.paid) > 0 && <div className="tiny muted mt8">{t("c.paid")}: <Money v={x.paid} cur={x.currency} /> / <Money v={x.amount} cur={x.currency} /></div>}
              {!ro && (
                <div className="row mt12" style={{ gap: 8 }}>
                  <button className="btn sm payb" onClick={() => setSheet({ pay: x })}>{t("sup.pay")}</button>
                  {me?.member?.perms.delete && <button className="btn sm danger" onClick={async () => { if (await ask(t("c.delete_q"), { danger: true, ok: t("c.delete") })) { await api(`/api/suppliers/debts/${x.id}`, { method: "DELETE" }); load(); } }}><ITrash /></button>}
                </div>
              )}
            </div>
          );
        })}
        {d.suppliers.length > 0 && (
          <>
            <h3 style={{ margin: "6px 0 0" }}>{t("sup.list")}</h3>
            <div className="list">
              {d.suppliers.map((s: any) => (
                <div key={s.id} className="li" style={{ cursor: "default" }}>
                  <div className="grow"><div className="t1">{s.name}</div><div className="t2">{s.phone ? fmtPhone(s.phone) : "—"}</div></div>
                  <Money v={s.rest_uzs} className="bold" />
                  {s.phone && <a className="iconbtn" href={`tel:+${s.phone}`}><IPhone /></a>}
                </div>
              ))}
            </div>
          </>
        )}
        {closed.length > 0 && <div className="small faint">{t("sup.closed_n", { n: closed.length })}</div>}
      </div>
      <Sheet open={sheet === "supplier"} onClose={() => setSheet(null)} title={t("sup.new")}><SupplierForm onDone={() => { setSheet(null); load(); }} /></Sheet>
      <Sheet open={sheet === "debt"} onClose={() => setSheet(null)} title={t("sup.new_debt")}><SupDebtForm suppliers={d.suppliers} onDone={() => { setSheet(null); load(); }} /></Sheet>
      <Sheet open={!!sheet && typeof sheet === "object"} onClose={() => setSheet(null)} title={t("sup.pay")}>
        {sheet && typeof sheet === "object" && <SupPay x={sheet.pay} onDone={() => { setSheet(null); load(); }} />}
      </Sheet>
      {confirmEl}
    </>
  );
}

function SupplierForm({ onDone }: { onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [f, setF] = useState({ name: "", phone: "", note: "" });
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/suppliers", { body: f }); toast(t("c.saved")); onDone(); } catch (er) { toast(errMsg(er), true); } }}>
      <label className="f">{t("sup.name")}<input className="input" required minLength={2} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="f">{t("f.phone")}<input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      <button className="btn primary big block">{t("c.save")}</button>
    </form>
  );
}

function SupDebtForm({ suppliers, onDone }: { suppliers: any[]; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const today = todayTk();
  const [f, setF] = useState<any>({ supplierId: suppliers[0]?.id, amount: 0, due: addDays(today, 14), note: "" });
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/suppliers/debts", { body: f }); toast(t("c.saved")); onDone(); } catch (er) { toast(errMsg(er), true); } }}>
      <label className="f">{t("sup.supplier")}<select className="input" value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: Number(e.target.value) })}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className="f">{t("f.amount")}<MoneyInput value={f.amount} onChange={(n) => setF({ ...f, amount: n })} /></label>
      <label className="f">{t("f.due")}<input type="date" className="input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></label>
      <label className="f">{t("f.note")}<input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={t("sup.note_ph")} /></label>
      <button className="btn primary big block" disabled={!(f.amount > 0)}>{t("c.save")}</button>
    </form>
  );
}

function SupPay({ x, onDone }: { x: any; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const rest = Number(x.amount) - Number(x.paid);
  const [a, setA] = useState(rest);
  return (
    <div className="stack">
      <div><b>{x.supplier}</b> · {t("debt.rest")}: <Money v={rest} cur={x.currency} className="bold" /></div>
      <MoneyInput value={a} onChange={setA} cur={x.currency} autoFocus />
      <button className="btn payb big block" disabled={!(a > 0) || a > rest + 0.001} onClick={async () => { try { await api(`/api/suppliers/debts/${x.id}/pay`, { body: { amount: a } }); toast(t("c.saved")); onDone(); } catch (e) { toast(errMsg(e), true); } }}>{t("sup.pay")}</button>
    </div>
  );
}
