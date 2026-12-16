"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppProvider, useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Money, Sheet, MoneyInput, Banner, useConfirm } from "@/components/ui";
import { LangPicker } from "@/components/shell";
import { fmtDate, fmtDateTime, diffDays } from "@/lib/dates";
import { fmtPhone } from "@/lib/phone";

const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

function Admin() {
  const { t, me, loading, error, toast, errMsg } = useApp();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState<null | "add" | "broadcast" | "settings" | { pay: any }>(null);
  const [confirmEl, ask] = useConfirm();
  const load = useCallback(() => api("/api/admin").then(setD).catch((e) => toast(errMsg(e), true)), [toast, errMsg]);
  useEffect(() => { if (me?.isSuper) load(); }, [me, load]);
  useEffect(() => { if (error === "unauthorized") location.href = window.Telegram?.WebApp?.initData ? "/tg?next=%2Fadmin" : "/login"; }, [error]);
  if (loading || !me) return <Spinner />;
  if (!me.user.lang) return <LangPicker />;
  if (!me.isSuper) return <div className="main"><Banner kind="err">{t("err.forbidden")}</Banner></div>;
  if (!d) return <Spinner />;
  const today = todayTk();
  const shops = d.shops.filter((s: any) => !q || (s.name + " " + s.owner + " " + (s.owner_phone || "")).toLowerCase().includes(q.toLowerCase()));
  const patch = async (id: number, body: any) => { try { await api(`/api/admin/shops/${id}`, { method: "PATCH", body }); toast(t("c.saved")); load(); } catch (e) { toast(errMsg(e), true); } };
  return (
    <>
      <Topbar title={"⚙️ " + t("nav.admin")} right={<Link className="btn sm" href="/app">{t("adm.to_app")}</Link>} />
      <div className="main stack">
        <div className="grid2">
          <div className="tile hero"><div className="lbl">{t("adm.revenue_month")}</div><div className="val"><Money v={d.stats.revenue_month} /></div><div className="sub">{t("adm.revenue_total")}: <Money v={d.stats.revenue_total} /></div></div>
          <div className="tile"><div className="lbl">{t("adm.shops_total")}</div><div className="val">{d.stats.total}</div><div className="sub">{t("adm.active")}: {d.stats.active} · {t("adm.active7")}: {d.stats.active7}</div></div>
        </div>
        {d.stats.expiring > 0 && <Banner kind="warn">{t("adm.expiring", { n: d.stats.expiring })}</Banner>}
        <div className="grid3">
          <button className="btn primary" onClick={() => setSheet("add")}>＋ {t("adm.add_shop")}</button>
          <button className="btn" onClick={() => setSheet("broadcast")}>📢 {t("adm.broadcast")}</button>
          <button className="btn" onClick={() => setSheet("settings")}>⚙️ {t("adm.settings")}</button>
        </div>
        {!d.shops.some((s: any) => s.is_demo) && (
          <button className="btn block" onClick={async () => { try { await api("/api/admin/demo-shop", { body: {} }); toast(t("c.saved")); load(); } catch (e) { toast(errMsg(e), true); } }}>🧪 {t("adm.demo_shop")}</button>
        )}
        <input className="input" placeholder={t("c.search_ph")} value={q} onChange={(e) => setQ(e.target.value)} />
        {shops.map((s: any) => {
          const left = diffDays(today, s.paid_until);
          return (
            <div key={s.id} className="card">
              <div className="row between">
                <div className="grow">
                  <div className="bold" style={{ fontSize: "1.1rem" }}>{s.name} {s.is_demo && <span className="badge gray">demo</span>} {s.blocked && <span className="badge red">{t("adm.blocked")}</span>}</div>
                  <div className="small muted">{s.owner || "—"} · {s.owner_phone ? fmtPhone(s.owner_phone) : "—"}</div>
                  {s.address && <div className="tiny faint">📍 {s.address}</div>}
                </div>
                <span className={"badge " + (left < 0 ? "red" : left <= 3 ? "yellow" : "green")}>{left < 0 ? t("adm.expired") : t("adm.days_left", { n: left })}</span>
              </div>
              <div className="grid3 mt12 small">
                <div><div className="faint tiny">{t("dash.customers")}</div><b>{s.customers}</b></div>
                <div><div className="faint tiny">{t("adm.paid_until")}</div><b>{fmtDate(s.paid_until)}</b></div>
                <div><div className="faint tiny">{t("adm.last_active")}</div><b>{fmtDateTime(s.last_active_at)}</b></div>
              </div>
              <div className="tiny faint mt8">{t("dash.total")}: <Money v={s.receivable} /> · {t("adm.members")}: {s.members}</div>
              <div className="row wrap mt12" style={{ gap: 8 }}>
                <button className="btn sm payb" onClick={() => setSheet({ pay: s })}>✅ {t("adm.paid")}</button>
                <button className="btn sm" onClick={async () => { if (await ask(s.blocked ? t("adm.unblock_q") : t("adm.block_q"), { danger: !s.blocked })) patch(s.id, { blocked: !s.blocked }); }}>{s.blocked ? t("adm.unblock") : t("adm.block")}</button>
                {s.owner_phone && <a className="btn sm" href={`tel:+${s.owner_phone}`}>📞</a>}
                {s.is_demo ? (
                  <button className="btn sm danger" onClick={async () => { if (await ask(t("adm.del_demo_q"), { danger: true })) { await api(`/api/admin/shops/${s.id}`, { method: "DELETE" }); load(); } }}>🗑 {t("adm.del_demo")}</button>
                ) : (
                  <button className="btn sm danger" onClick={async () => {
                    const typed = window.prompt(t("adm.del_shop_q", { name: s.name }));
                    if (typed === null) return;
                    try { await api(`/api/admin/shops/${s.id}?confirm=${encodeURIComponent(typed)}`, { method: "DELETE" }); toast(t("c.deleted")); load(); } catch (e) { toast(errMsg(e), true); }
                  }}>🗑</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <Sheet open={sheet === "add"} onClose={() => setSheet(null)} title={t("adm.add_shop")}><AddShop onDone={() => { setSheet(null); load(); }} trial={d.settings.trialDays} /></Sheet>
      <Sheet open={sheet === "broadcast"} onClose={() => setSheet(null)} title={t("adm.broadcast")}><Broadcast onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title={t("adm.settings")}><AdmSettings s={d.settings} onDone={() => { setSheet(null); load(); }} /></Sheet>
      <Sheet open={!!sheet && typeof sheet === "object"} onClose={() => setSheet(null)} title={t("adm.paid")}>
        {sheet && typeof sheet === "object" && <PaySub shop={sheet.pay} price={d.settings.price} onDone={() => { setSheet(null); load(); }} />}
      </Sheet>
      {confirmEl}
    </>
  );
}

function PaySub({ shop, price, onDone }: { shop: any; price: number; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [months, setMonths] = useState(1);
  const [amount, setAmount] = useState(price);
  return (
    <div className="stack">
      <div><b>{shop.name}</b> · {t("adm.paid_until")}: {fmtDate(shop.paid_until)}</div>
      <div className="chips">{[1, 2, 3, 6, 12].map((m) => <button key={m} className={"chip" + (months === m ? " on" : "")} onClick={() => { setMonths(m); setAmount(price * m); }}>{t("adm.months", { n: m })}</button>)}</div>
      <label className="f">{t("adm.amount")}<MoneyInput value={amount} onChange={setAmount} /></label>
      <button className="btn payb big block" onClick={async () => { try { await api(`/api/admin/shops/${shop.id}`, { method: "PATCH", body: { paid: { months, amount } } }); toast(t("c.saved")); onDone(); } catch (e) { toast(errMsg(e), true); } }}>✅ {t("adm.confirm_paid")}</button>
    </div>
  );
}

function AddShop({ onDone, trial }: { onDone: () => void; trial: number }) {
  const { t, toast, errMsg } = useApp();
  const [f, setF] = useState({ name: "", ownerName: "", ownerPhone: "+998 ", address: "", days: trial });
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/admin/shops", { body: f }); toast(t("c.saved")); onDone(); } catch (er) { toast(errMsg(er), true); } }}>
      <label className="f">{t("onb.shop_name")}<input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="f">{t("onb.owner_name")}<input className="input" value={f.ownerName} onChange={(e) => setF({ ...f, ownerName: e.target.value })} /></label>
      <label className="f">{t("adm.owner_phone")}<input className="input" inputMode="tel" required value={f.ownerPhone} onChange={(e) => setF({ ...f, ownerPhone: e.target.value })} /></label>
      <label className="f">{t("onb.address")}<input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
      <label className="f">{t("adm.trial_days")}<input className="input" type="number" value={f.days} onChange={(e) => setF({ ...f, days: Number(e.target.value) })} /></label>
      <div className="tiny faint">{t("adm.add_hint")}</div>
      <button className="btn primary big block">{t("c.save")}</button>
    </form>
  );
}

function Broadcast({ onDone }: { onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [text, setText] = useState("");
  const [sellers, setSellers] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack">
      <textarea className="input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("adm.broadcast_ph")} />
      <label className="row"><input type="checkbox" checked={sellers} onChange={(e) => setSellers(e.target.checked)} style={{ width: 22, height: 22 }} /> {t("adm.include_sellers")}</label>
      <button className="btn primary big block" disabled={busy || text.trim().length < 2} onClick={async () => {
        setBusy(true);
        try { const r = await api("/api/admin/broadcast", { body: { text, sellers } }); toast(t("adm.sent", { n: r.sent, total: r.total })); onDone(); } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
      }}>{busy ? "…" : t("adm.send")}</button>
    </div>
  );
}

function AdmSettings({ s, onDone }: { s: any; onDone: () => void }) {
  const { t, toast, errMsg } = useApp();
  const [f, setF] = useState({ price: Number(s.price) || 79000, trialDays: s.trialDays ?? 14, payInfo: s.payInfo || "", support: s.support || "" });
  return (
    <div className="stack">
      <label className="f">{t("adm.price")}<MoneyInput value={f.price} onChange={(n) => setF({ ...f, price: n })} /></label>
      <label className="f">{t("adm.trial_days")}<input className="input" type="number" value={f.trialDays} onChange={(e) => setF({ ...f, trialDays: Number(e.target.value) })} /></label>
      <label className="f">{t("adm.pay_info")}<textarea className="input" value={f.payInfo} onChange={(e) => setF({ ...f, payInfo: e.target.value })} placeholder={t("adm.pay_info_ph")} /></label>
      <label className="f">{t("adm.support")}<input className="input" value={f.support} onChange={(e) => setF({ ...f, support: e.target.value })} placeholder="@username, +998 ..." /></label>
      <button className="btn primary big block" onClick={async () => { try { await api("/api/admin/settings", { method: "PUT", body: f }); toast(t("c.saved")); onDone(); } catch (e) { toast(errMsg(e), true); } }}>{t("c.save")}</button>
    </div>
  );
}

export default function Page() {
  return <AppProvider><Admin /></AppProvider>;
}
