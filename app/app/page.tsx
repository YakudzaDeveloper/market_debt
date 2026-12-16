"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp, api } from "@/components/app-context";
import { Money, Spinner, Banner, Topbar } from "@/components/ui";
import { MonthlyBars, AgingBars, TopDebtors } from "@/components/charts";
import { IPlus, ICash, IUsers, IPhone, IAlert, ICalendar } from "@/components/icons";
import { fmtDate, diffDays } from "@/lib/dates";
import { fmtPhone } from "@/lib/phone";

export default function Dashboard() {
  const { t, me, errMsg } = useApp();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api("/api/dashboard").then(setD).catch((e) => setErr(errMsg(e)));
  }, [errMsg]);

  const quick = (
    <div className="grid2">
      <Link href="/app/debt" className="btn debtb big"><IPlus />{t("nav.new_debt")}</Link>
      {me?.member?.perms.payments ? <Link href="/app/pay" className="btn payb big"><ICash />{t("nav.pay")}</Link> : <Link href="/app/customers" className="btn big"><IUsers />{t("nav.customers")}</Link>}
    </div>
  );

  return (
    <>
      <Topbar title={me?.shop?.name || t("app.name")} right={me && me.shops.length > 1 ? <Link className="btn sm" href="/app/settings#shops">⇄</Link> : undefined} />
      <div className="main stack">
        {err && <Banner kind="err">{err}</Banner>}
        {!d && !err && <Spinner />}
        {d && quick}
        {d && d.limited && <SellerHome d={d} />}
        {d && !d.limited && (
          <>
            <Link href="/app/customers?f=debtors" className="tile hero">
              <div className="lbl">{t("dash.total")}</div>
              <div className="val"><Money v={d.totals.total_uzs} /></div>
              <div className="sub">
                {Number(d.totals.total_usd) > 0 && <><Money v={d.totals.total_usd} cur="USD" /> · </>}
                {t("dash.debtors_n", { n: d.totals.debtors_n })}
              </div>
            </Link>
            <div className="grid2">
              <Link href="/app/customers?f=overdue" className="tile red">
                <div className="lbl"><IAlert className="" />{t("dash.overdue")}</div>
                <div className="val"><Money v={d.totals.overdue_uzs} /></div>
                <div className="sub">{t("c.people", { n: d.totals.overdue_n })}</div>
              </Link>
              <Link href="/app/customers?f=today" className="tile orange">
                <div className="lbl">{t("dash.today")}</div>
                <div className="val"><Money v={d.totals.today_uzs} /></div>
                <div className="sub">{t("c.people", { n: d.totals.today_n })}</div>
              </Link>
              <div className="tile">
                <div className="lbl">{t("dash.week")}</div>
                <div className="val"><Money v={d.totals.week_uzs} /></div>
                <div className="sub">{t("c.people", { n: d.totals.week_n })}</div>
              </div>
              <div className="tile green">
                <div className="lbl">{t("dash.collected_month")}</div>
                <div className="val"><Money v={d.totals.collected_uzs} /></div>
                <div className="sub">{t("dash.given_month")}: <Money v={d.totals.given_uzs} /></div>
              </div>
            </div>
            <DueList rows={d.dueToday} />
            <div className="card">
              <h2>{t("dash.monthly")}</h2>
              <MonthlyBars data={d.monthly} />
            </div>
            <div className="card">
              <h2>{t("dash.aging")}</h2>
              <AgingBars aging={d.aging} />
            </div>
            {d.top.length > 0 && (
              <div className="card">
                <h2>{t("dash.top10")}</h2>
                <TopDebtors rows={d.top} />
              </div>
            )}
            <div className="card">
              <h2>{t("dash.sellers")}</h2>
              <div className="scrollx">
                <table className="tbl">
                  <thead><tr><th>{t("f.name")}</th><th className="r">{t("dash.wrote")}</th><th className="r">{t("dash.received")}</th></tr></thead>
                  <tbody>
                    {d.sellers.map((s: any) => (
                      <tr key={s.id}>
                        <td><b>{s.name || "—"}</b><div className="tiny faint">{t("role." + s.role)}</div></td>
                        <td className="r"><Money v={s.debts_sum} className="debt" /><div className="tiny faint">{t("c.times", { n: s.debts_n })}</div></td>
                        <td className="r"><Money v={s.pays_sum} className="pay" /><div className="tiny faint">{t("c.times", { n: s.pays_n })}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tiny faint mt8">{t("dash.this_month_note")}</div>
            </div>
            <div className="grid2">
              <div className="tile"><div className="lbl">{t("dash.customers")}</div><div className="val">{d.totals.customers_n}</div></div>
              <div className="tile"><div className="lbl">{t("dash.linked")}</div><div className="val">{d.totals.linked_n}</div><div className="sub">{t("dash.linked_hint")}</div></div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function DueList({ rows }: { rows: any[] }) {
  const { t, me } = useApp();
  if (!rows?.length) return null;
  const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  return (
    <div className="card" style={{ padding: 0 }}>
      <h2 style={{ padding: "14px 16px 0" }}><ICalendar className="" /> {t("dash.call_list")}</h2>
      <div className="small muted" style={{ padding: "2px 16px 8px" }}>{t("dash.call_hint")}</div>
      <div>
        {rows.map((r) => {
          const late = diffDays(r.due, today);
          return (
            <div key={r.id + r.currency} className="li" style={{ cursor: "default" }}>
              <Link href={`/app/customers/${r.id}`} className="grow" style={{ color: "inherit" }}>
                <div className="t1 ellipsis">{r.name}</div>
                <div className="t2">
                  <Money v={r.rest} cur={r.currency} className="debt bold" /> · {late > 0 ? <span className="debt">{t("c.days_late", { n: late })}</span> : <span className="warnc">{t("c.due_today")}</span>}
                </div>
              </Link>
              {r.phone && (
                <a className="btn sm payb" href={`tel:+${r.phone}`} aria-label={fmtPhone(r.phone)}><IPhone />{t("c.call")}</a>
              )}
            </div>
          );
        })}
      </div>
      {me && null}
    </div>
  );
}

function SellerHome({ d }: { d: any }) {
  const { t } = useApp();
  return (
    <>
      <div className="grid2">
        <div className="tile">
          <div className="lbl">{t("dash.my_debts_today")}</div>
          <div className="val"><Money v={d.mine.debts_sum} /></div>
          <div className="sub">{t("c.times", { n: d.mine.debts_n })}</div>
        </div>
        <div className="tile green">
          <div className="lbl">{t("dash.my_pays_today")}</div>
          <div className="val"><Money v={d.mine.pays_sum} /></div>
          <div className="sub">{t("c.times", { n: d.mine.pays_n })}</div>
        </div>
      </div>
      <DueList rows={d.dueToday} />
      <div className="small faint center">{fmtDate(d.today)}</div>
    </>
  );
}
