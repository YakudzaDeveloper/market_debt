"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner, Empty, useDebounced, Bal } from "@/components/ui";
import { CustomerItem, CustRow } from "@/components/customers";
import { ISearch, IUsers, IUserPlus } from "@/components/icons";

function Inner() {
  const { t, me } = useApp();
  const sp = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [f, setF] = useState(sp.get("f") || "all");
  const dq = useDebounced(q, 200);
  const [rows, setRows] = useState<CustRow[] | null>(null);
  useEffect(() => {
    setRows(null);
    api(`/api/customers?q=${encodeURIComponent(dq)}&f=${f}`).then((r) => setRows(r.rows)).catch(() => setRows([]));
  }, [dq, f]);
  const filters = [["all", t("cf.all")], ["debtors", t("cf.debtors")], ["overdue", t("cf.overdue")], ["today", t("cf.today")], ["red", t("cf.red")]];
  const sum = rows?.reduce((s, r) => s + Number(r.uzs), 0) || 0;
  const sumUsd = rows?.reduce((s, r) => s + Number(r.usd), 0) || 0;
  return (
    <>
      <Topbar title={t("nav.customers")} right={me?.member?.perms.customers ? <Link className="btn sm primary" href="/app/customers/new"><IUserPlus />{t("c.add")}</Link> : undefined} />
      <div className="main stack">
        <div className="search">
          <ISearch />
          <input className="input" placeholder={t("c.search_ph")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="tabs">
          {filters.map(([k, l]) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{l}</button>)}
        </div>
        {rows && rows.length > 0 && f !== "all" && (
          <div className="small muted">{t("c.people", { n: rows.length })} · <Bal uzs={sum} usd={sumUsd} className="bold" /></div>
        )}
        {!rows ? <Spinner /> : rows.length === 0 ? (
          <Empty icon={<IUsers />} text={q ? t("c.not_found") : t("cust.empty")}>
            {me?.member?.perms.customers && <Link className="btn primary" href="/app/customers/new"><IUserPlus />{t("cust.new")}</Link>}
          </Empty>
        ) : (
          <div className="list">{rows.map((c) => <CustomerItem key={c.id} c={c} onClick={() => router.push(`/app/customers/${c.id}`)} />)}</div>
        )}
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}
