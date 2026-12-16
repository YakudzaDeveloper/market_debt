"use client";
import { use, useEffect, useState } from "react";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner } from "@/components/ui";
import { IPrint } from "@/components/icons";
import { fmtDate } from "@/lib/dates";
import { groupNum, fmtMoney } from "@/lib/money";

export default function Akt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, lang } = useApp();
  const [d, setD] = useState<any>(null);
  useEffect(() => { api(`/api/customers/${id}/akt?lang=${lang}`).then(setD); }, [id, lang]);
  if (!d) return <Spinner />;
  return (
    <>
      <Topbar title={t("akt.title")} back right={<button className="btn sm primary" onClick={() => window.print()}><IPrint />{t("akt.print_btn")}</button>} />
      <div className="main">
        <div className="card" style={{ background: "#fff", color: "#111" }}>
          <h2 style={{ fontSize: "1.3rem" }}>{t("akt.title")}</h2>
          <div><b>{t("akt.shop")}:</b> {d.shop.name} {d.shop.phone && "· " + d.shop.phone}</div>
          <div><b>{t("akt.customer")}:</b> {d.customer.name} {d.customer.phone && "· " + d.customer.phone}</div>
          {(d.customer.village || d.customer.landmark) && <div className="small" style={{ color: "#555" }}>{[d.customer.village, d.customer.landmark].filter(Boolean).join(", ")}</div>}
          <div className="small" style={{ color: "#555" }}>{t("akt.date")}: {fmtDate(d.date)}</div>
          {d.sections.length === 0 && <p>{t("akt.empty")}</p>}
          {d.sections.map((s: any) => {
            const n = (v: number) => (v ? (s.currency === "USD" ? groupNum(v, 2) : groupNum(v)) : "");
            return (
              <div key={s.currency} className="mt16">
                <h3 style={{ color: "#111" }}>{s.currency === "USD" ? "USD ($)" : t("akt.uzs")}</h3>
                <div className="scrollx">
                  <table className="tbl" style={{ color: "#111" }}>
                    <thead><tr><th>{t("akt.col_date")}</th><th>{t("akt.col_op")}</th><th className="r">{t("akt.col_debit")}</th><th className="r">{t("akt.col_credit")}</th><th className="r">{t("akt.col_balance")}</th></tr></thead>
                    <tbody>
                      {s.rows.map((r: any, i: number) => (
                        <tr key={i}><td className="num">{fmtDate(r.date)}</td><td>{r.text}</td><td className="r num">{n(r.debit)}</td><td className="r num">{n(r.credit)}</td><td className="r num bold">{n(r.balance)}</td></tr>
                      ))}
                      <tr><td /><td className="bold">{t("akt.total")}</td><td className="r num bold">{n(s.debit)}</td><td className="r num bold">{n(s.credit)}</td><td className="r num bold">{n(s.balance)}</td></tr>
                    </tbody>
                  </table>
                </div>
                <p className="bold">{t("akt.final", { amount: fmtMoney(s.balance, s.currency, lang) })}</p>
              </div>
            );
          })}
          <div className="grid2 mt24"><div>{t("akt.shop")}: ________________</div><div>{t("akt.customer")}: ________________</div></div>
        </div>
      </div>
    </>
  );
}
