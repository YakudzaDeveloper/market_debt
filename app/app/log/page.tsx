"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Empty } from "@/components/ui";
import { IHistory } from "@/components/icons";
import { fmtDateTime } from "@/lib/dates";
import { fmtMoney } from "@/lib/money";

export default function Log() {
  const { t, lang } = useApp();
  const [rows, setRows] = useState<any[] | null>(null);
  const [more, setMore] = useState(true);
  const load = async (before?: number) => {
    const r = await api(`/api/audit${before ? "?before=" + before : ""}`);
    setRows((x) => (before ? [...(x || []), ...r.rows] : r.rows));
    setMore(r.rows.length === 100);
  };
  useEffect(() => { load(); }, []);
  const describe = (r: any) => {
    const d = r.details || {};
    const amt = d.amount ? " · " + fmtMoney(Number(d.amount), d.currency || "UZS", lang) : "";
    const who = d.customer || d.name || d.supplier || "";
    return `${t("act." + r.action)} — ${t("ent." + r.entity)}${who ? ": " + who : ""}${amt}`;
  };
  const href = (r: any) => (r.entity === "customer" ? `/app/customers/${r.entity_id}` : null);
  return (
    <>
      <Topbar title={t("nav.log")} back="/app/more" />
      <div className="main stack">
        <div className="row"><p className="small muted grow" style={{ margin: 0 }}>{t("log.hint")}</p><Link className="btn sm" href="/app/trash">{t("nav.trash")}</Link></div>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty icon={<IHistory />} text={t("log.empty")} /> : (
          <div className="list">
            {rows.map((r) => {
              const h = href(r);
              const body = (
                <>
                  <span className={"badge " + (r.action === "delete" ? "red" : r.action === "update" ? "yellow" : r.action === "create" ? "green" : "gray")} style={{ minWidth: 10 }}>{r.action === "delete" ? "🗑" : r.action === "update" ? "✏️" : r.action === "create" ? "＋" : "•"}</span>
                  <div className="grow">
                    <div className="small" style={{ fontWeight: 600 }}>{describe(r)}</div>
                    <div className="tiny faint">{fmtDateTime(r.created_at)} · {r.who || "—"}</div>
                    {r.action === "update" && r.details?.before && <div className="tiny muted">{t("log.changed")}</div>}
                  </div>
                </>
              );
              return h ? <Link key={r.id} href={h} className="li">{body}</Link> : <div key={r.id} className="li" style={{ cursor: "default" }}>{body}</div>;
            })}
          </div>
        )}
        {rows && more && <button className="btn block" onClick={() => load(rows[rows.length - 1]?.id)}>{t("c.load_more")}</button>}
      </div>
    </>
  );
}
