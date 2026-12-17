"use client";
import { useEffect, useState } from "react";
import { useApp, api, apiBlob } from "@/components/app-context";
import { Topbar, Spinner, Money } from "@/components/ui";
import { MonthlyBars, AgingBars, TopDebtors } from "@/components/charts";
import { IDownload } from "@/components/icons";
import { Stats } from "@/components/stats";

export default function Reports() {
  const { t, toast, errMsg } = useApp();
  const [d, setD] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/dashboard").then(setD).catch((e) => toast(errMsg(e), true)); }, [toast, errMsg]);
  return (
    <>
      <Topbar title={t("nav.reports")} back="/app/more" />
      <div className="main stack">
        <Stats />
        <div className="card">
          <h2>{t("rep.export")}</h2>
          <p className="small muted" style={{ marginTop: 0 }}>{t("rep.export_hint")}</p>
          <button className="btn primary big block" disabled={busy} onClick={async () => {
            setBusy(true);
            try {
              const b = await apiBlob("/api/export");
              const url = URL.createObjectURL(b);
              const a = document.createElement("a"); a.href = url; a.download = `qarz-daftari-${new Date().toISOString().slice(0, 10)}.xlsx`; a.click();
              setTimeout(() => URL.revokeObjectURL(url), 5000);
            } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
          }}><IDownload />{busy ? "…" : t("rep.download")}</button>
        </div>
        {!d ? <Spinner /> : d.limited ? null : (
          <>
            <div className="card"><h2>{t("dash.monthly")}</h2><MonthlyBars data={d.monthly} /></div>
            <div className="card"><h2>{t("dash.aging")}</h2><AgingBars aging={d.aging} /></div>
            {d.top.length > 0 && <div className="card"><h2>{t("dash.top10")}</h2><TopDebtors rows={d.top} /></div>}
            <div className="card">
              <h2>{t("dash.sellers")}</h2>
              <table className="tbl">
                <thead><tr><th>{t("f.name")}</th><th className="r">{t("dash.wrote")}</th><th className="r">{t("dash.received")}</th></tr></thead>
                <tbody>{d.sellers.map((s: any) => (
                  <tr key={s.id}><td><b>{s.name || "—"}</b><div className="tiny faint">{t("role." + s.role)}</div></td>
                    <td className="r"><Money v={s.debts_sum} className="debt" /><div className="tiny faint">{t("c.times", { n: s.debts_n })}</div></td>
                    <td className="r"><Money v={s.pays_sum} className="pay" /><div className="tiny faint">{t("c.times", { n: s.pays_n })}</div></td></tr>
                ))}</tbody>
              </table>
              <div className="tiny faint mt8">{t("dash.this_month_note")}</div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
