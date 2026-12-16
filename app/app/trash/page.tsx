"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Money, Empty } from "@/components/ui";
import { ITrash } from "@/components/icons";
import { fmtDateTime, fmtDate } from "@/lib/dates";

export default function Trash() {
  const { t, toast, errMsg, me } = useApp();
  const [d, setD] = useState<any>(null);
  const load = useCallback(() => api("/api/trash").then(setD).catch((e) => toast(errMsg(e), true)), [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  const restore = async (path: string) => {
    try { await api(path, { body: {} }); toast(t("trash.restored")); load(); } catch (e) { toast(errMsg(e), true); }
  };
  const ro = me?.shop?.readOnly;
  return (
    <>
      <Topbar title={t("nav.trash")} back="/app/more" />
      <div className="main stack">
        <p className="small muted" style={{ margin: 0 }}>{t("trash.hint")}</p>
        {!d ? <Spinner /> : d.debts.length + d.payments.length + d.customers.length === 0 ? <Empty icon={<ITrash />} text={t("trash.empty")} /> : (
          <>
            {d.debts.length > 0 && <h3 style={{ margin: 0 }}>{t("cust.debts")}</h3>}
            {d.debts.map((x: any) => (
              <div key={"d" + x.id} className="card row">
                <div className="grow"><b>{x.name}</b> · <Money v={x.amount} cur={x.currency} className="debt" /><div className="tiny faint">{fmtDate(x.given_at)} · {t("trash.deleted_at")}: {fmtDateTime(x.deleted_at)} · {x.who || ""}</div></div>
                {!ro && <button className="btn sm" onClick={() => restore(`/api/debts/${x.id}/restore`)}>{t("trash.restore")}</button>}
              </div>
            ))}
            {d.payments.length > 0 && <h3 style={{ margin: 0 }}>{t("cust.payments")}</h3>}
            {d.payments.map((x: any) => (
              <div key={"p" + x.id} className="card row">
                <div className="grow"><b>{x.name}</b> · <Money v={x.amount} cur={x.currency} className="pay" /><div className="tiny faint">{fmtDate(x.paid_at)} · {t("trash.deleted_at")}: {fmtDateTime(x.deleted_at)} · {x.who || ""}</div></div>
                {!ro && <button className="btn sm" onClick={() => restore(`/api/payments/${x.id}/restore`)}>{t("trash.restore")}</button>}
              </div>
            ))}
            {d.customers.length > 0 && <h3 style={{ margin: 0 }}>{t("nav.customers")}</h3>}
            {d.customers.map((x: any) => (
              <div key={"c" + x.id} className="card row">
                <div className="grow"><b>{x.name}</b><div className="tiny faint">{t("trash.deleted_at")}: {fmtDateTime(x.deleted_at)} · {x.who || ""}</div></div>
                {!ro && <button className="btn sm" onClick={() => restore(`/api/customers/${x.id}/restore`)}>{t("trash.restore")}</button>}
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
}
