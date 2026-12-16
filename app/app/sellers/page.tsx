"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Sheet, Switch, QR, copyText, openTelegramLink, Banner } from "@/components/ui";
import { IUserPlus, ICopy, ISend } from "@/components/icons";
import { fmtPhone } from "@/lib/phone";

const PERMS = ["payments", "customers", "edit", "delete", "reports", "suppliers"] as const;

export default function Sellers() {
  const { t, toast, errMsg, me } = useApp();
  const [rows, setRows] = useState<any[] | null>(null);
  const [inv, setInv] = useState<string | null>(null);
  const [perms, setPerms] = useState<any>({ payments: true, customers: true, edit: false, delete: false, reports: false, suppliers: false });
  const [invOpen, setInvOpen] = useState(false);
  const load = useCallback(() => api("/api/members").then((r) => setRows(r.rows)).catch((e) => toast(errMsg(e), true)), [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  const patch = async (id: number, body: any) => {
    try { await api(`/api/members/${id}`, { method: "PATCH", body }); load(); } catch (e) { toast(errMsg(e), true); }
  };
  return (
    <>
      <Topbar title={t("nav.sellers")} back="/app/more" />
      <div className="main stack">
        <p className="small muted" style={{ margin: 0 }}>{t("sel.hint")}</p>
        {!me?.shop?.readOnly && <button className="btn primary big block" onClick={() => { setInv(null); setInvOpen(true); }}><IUserPlus />{t("sel.invite")}</button>}
        {!rows ? <Spinner /> : rows.map((m) => (
          <div key={m.id} className="card">
            <div className="row between">
              <div>
                <b>{m.name || "—"}</b>
                <div className="small muted">{m.phone ? fmtPhone(m.phone) : ""} · {t("role." + m.role)}</div>
              </div>
              {!m.active && <span className="badge gray">{t("sel.off")}</span>}
            </div>
            {m.role === "seller" && (
              <div className="mt8">
                {PERMS.map((p) => (
                  <Switch key={p} label={t("perm." + p)} checked={!!m.perms?.[p]} onChange={(v) => patch(m.id, { perms: { ...m.perms, [p]: v } })} />
                ))}
                <div className="sep" />
                <Switch label={t("sel.active")} checked={m.active} onChange={(v) => patch(m.id, { active: v })} />
              </div>
            )}
          </div>
        ))}
      </div>
      <Sheet open={invOpen} onClose={() => setInvOpen(false)} title={t("sel.invite")}>
        {!inv ? (
          <div className="stack">
            <p className="small muted" style={{ margin: 0 }}>{t("sel.perms_hint")}</p>
            {PERMS.map((p) => <Switch key={p} label={t("perm." + p)} checked={!!perms[p]} onChange={(v) => setPerms({ ...perms, [p]: v })} />)}
            <button className="btn primary big block" onClick={async () => {
              try { const r = await api("/api/members/invite", { body: { perms } }); if (r.error) toast(errMsg({ code: r.error }), true); else setInv(r.url); } catch (e) { toast(errMsg(e), true); }
            }}>{t("sel.make_link")}</button>
          </div>
        ) : (
          <div className="stack center">
            <Banner kind="info">{t("sel.link_hint")}</Banner>
            <div><QR text={inv} /></div>
            <div className="small" style={{ wordBreak: "break-all" }}>{inv}</div>
            <div className="grid2">
              <button className="btn" onClick={async () => { await copyText(inv); toast(t("c.copied")); }}><ICopy />{t("c.copy")}</button>
              <button className="btn primary" onClick={() => openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(inv)}&text=${encodeURIComponent(t("sel.share_text", { shop: me?.shop?.name || "" }))}`)}><ISend />{t("c.share")}</button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
