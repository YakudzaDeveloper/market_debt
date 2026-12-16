"use client";
import { useEffect, useState } from "react";
import { useApp, api } from "./app-context";
import { Avatar, Bal, Empty, Sheet, Spinner, trustOf, useDebounced, compressImage, AuthImg, MoneyInput } from "./ui";
import { ISearch, IUsers, IUserPlus, ICamera, IX } from "./icons";
import { fmtDate } from "@/lib/dates";
import { fmtPhone } from "@/lib/phone";
import { LANGS, LANG_NAMES } from "@/lib/i18n";

export type CustRow = {
  id: number; name: string; phone: string | null; village: string | null; landmark: string | null; trust_manual: string | null; trust_auto: string;
  linked: boolean; photo_id: number | null; uzs: number; usd: number; overdue_uzs: number; overdue_usd: number; next_due: string | null; maxlate: number;
};

export function CustomerItem({ c, onClick }: { c: CustRow; onClick: () => void }) {
  const { t } = useApp();
  const debt = Number(c.uzs) > 0 || Number(c.usd) > 0;
  const late = Number(c.maxlate) > 0;
  return (
    <button className="li" onClick={onClick}>
      <Avatar name={c.name} photoId={c.photo_id} trust={trustOf(c)} />
      <div className="grow">
        <div className="t1 ellipsis">{c.name}</div>
        <div className="t2 ellipsis">{[c.phone ? fmtPhone(c.phone) : null, c.village].filter(Boolean).join(" · ") || "—"}</div>
      </div>
      <div style={{ textAlign: "right" }}>
        {debt ? <Bal uzs={c.uzs} usd={c.usd} className={"bold " + (late ? "debt" : "")} /> : <span className="badge green">{t("c.no_debt")}</span>}
        {debt && c.next_due && (
          <div className="tiny" style={{ color: late ? "var(--debt)" : "var(--ink-3)" }}>
            {late ? t("c.days_late", { n: c.maxlate }) : fmtDate(c.next_due)}
          </div>
        )}
      </div>
    </button>
  );
}

export function CustomerPicker({ onPick, debtorsFirst }: { onPick: (c: CustRow) => void; debtorsFirst?: boolean }) {
  const { t, me } = useApp();
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 200);
  const [rows, setRows] = useState<CustRow[] | null>(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    api(`/api/customers?q=${encodeURIComponent(dq)}&f=${debtorsFirst && !dq ? "debtors" : "all"}`).then((r) => setRows(r.rows)).catch(() => setRows([]));
  }, [dq, debtorsFirst]);
  return (
    <div className="stack">
      <div className="search">
        <ISearch />
        <input className="input" autoFocus placeholder={t("c.search_ph")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {me?.member?.perms.customers && !debtorsFirst && (
        <button className="btn block" onClick={() => setAdding(true)}><IUserPlus />{t("cust.new")}</button>
      )}
      {!rows ? <Spinner /> : rows.length === 0 ? (
        <Empty icon={<IUsers />} text={q ? t("c.not_found") : t("cust.empty")} />
      ) : (
        <div className="list">{rows.map((c) => <CustomerItem key={c.id} c={c} onClick={() => onPick(c)} />)}</div>
      )}
      <Sheet open={adding} onClose={() => setAdding(false)} title={t("cust.new")}>
        <CustomerForm initial={{ name: q }} onSaved={async (id) => {
          setAdding(false);
          const r = await api(`/api/customers/${id}`);
          onPick({ ...r.customer, uzs: r.balance.UZS, usd: r.balance.USD, overdue_uzs: 0, overdue_usd: 0, maxlate: 0, next_due: null });
        }} compact />
      </Sheet>
    </div>
  );
}

export function CustomerForm({ initial, id, onSaved, compact }: { initial?: any; id?: number; onSaved: (id: number) => void; compact?: boolean }) {
  const { t, toast, errMsg, lang } = useApp();
  const [f, setF] = useState<any>({ name: "", phone: "", village: "", landmark: "", note: "", credit_limit: 0, photo_id: null, lang, ...(initial || {}) });
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(!compact);
  const [dup, setDup] = useState<{ id: number; name: string } | null>(null);
  const [villages, setVillages] = useState<string[]>([]);
  useEffect(() => {
    api("/api/customers?f=all").then((r) => {
      const s = new Set<string>();
      for (const c of r.rows) if (c.village) s.add(c.village);
      setVillages([...s].slice(0, 50));
    }).catch(() => {});
  }, []);
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }));
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = id ? await api(`/api/customers/${id}`, { method: "PATCH", body: f }) : await api("/api/customers", { body: f });
          if (r.error === "duplicate_phone") { setDup({ id: r.id, name: r.name }); return; }
          toast(t("c.saved"));
          onSaved(id || r.id);
        } catch (er) {
          toast(errMsg(er), true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="f">{t("f.name")} *<input className="input" required minLength={2} autoFocus={!id} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={t("f.name_ph")} /></label>
      <label className="f">{t("f.phone")}<input className="input" inputMode="tel" value={f.phone ? (String(f.phone).startsWith("998") ? "+" + f.phone : f.phone) : ""} onChange={(e) => set("phone", e.target.value)} placeholder="+998 90 123 45 67" /></label>
      {dup && (
        <div className="banner warn">
          <div className="grow">{t("cust.dup", { name: dup.name })} <a href={`/app/customers/${dup.id}`}>{t("c.open")} →</a></div>
        </div>
      )}
      <label className="f">{t("f.village")}
        <input className="input" list="villages" value={f.village || ""} onChange={(e) => set("village", e.target.value)} placeholder={t("f.village_ph")} />
        <datalist id="villages">{villages.map((v) => <option key={v} value={v} />)}</datalist>
      </label>
      {!more && <button type="button" className="btn ghost" onClick={() => setMore(true)}>+ {t("c.more_fields")}</button>}
      {more && (
        <>
          <label className="f">{t("f.landmark")}<input className="input" value={f.landmark || ""} onChange={(e) => set("landmark", e.target.value)} placeholder={t("f.landmark_ph")} /></label>
          <label className="f">{t("f.limit")}<MoneyInput value={Number(f.credit_limit) || 0} onChange={(n) => set("credit_limit", n)} /></label>
          <div className="tiny faint" style={{ marginTop: -6 }}>{t("f.limit_hint")}</div>
          <label className="f">{t("f.note")}<textarea className="input" value={f.note || ""} onChange={(e) => set("note", e.target.value)} /></label>
          <label className="f">{t("f.cust_lang")}
            <select className="input" value={f.lang || "kaa"} onChange={(e) => set("lang", e.target.value)}>
              {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
            </select>
          </label>
          <PhotoField id={f.photo_id} onChange={(pid) => set("photo_id", pid)} label={t("f.photo")} />
        </>
      )}
      <button className="btn primary big block" disabled={busy}>{t("c.save")}</button>
    </form>
  );
}

export function PhotoField({ id, onChange, label }: { id: number | null; onChange: (id: number | null) => void; label: string }) {
  const { t, toast, errMsg } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack s8">
      <span className="small bold muted">{label}</span>
      <div className="row">
        {id ? (
          <div style={{ width: 96, height: 96, borderRadius: 14, overflow: "hidden", border: "1px solid var(--border)" }}>
            <AuthImg id={id} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : null}
        <label className="btn" style={{ cursor: "pointer" }}>
          <ICamera />{busy ? "…" : t("c.choose_photo")}
          <input type="file" accept="image/*" capture="environment" hidden onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              const dataUrl = await compressImage(file);
              const r = await api("/api/images", { body: { dataUrl } });
              onChange(r.id);
            } catch (er) {
              toast(errMsg(er), true);
            } finally {
              setBusy(false);
            }
          }} />
        </label>
        {id ? <button type="button" className="iconbtn" onClick={() => onChange(null)} aria-label="remove"><IX /></button> : null}
      </div>
    </div>
  );
}
