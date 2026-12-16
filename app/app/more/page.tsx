"use client";
import Link from "next/link";
import { useApp } from "@/components/app-context";
import { Topbar } from "@/components/ui";
import { useNav } from "@/components/shell";

export default function More() {
  const { t, me } = useApp();
  const nav = useNav().filter((n) => !["/app", "/app/customers", "/app/debt", "/app/pay"].includes(n.href));
  return (
    <>
      <Topbar title={t("nav.more")} />
      <div className="main stack">
        <div className="card row">
          <span className="logo">Q</span>
          <div className="grow"><b>{me?.shop?.name}</b><div className="small muted">{me?.user.name} · {t("role." + (me?.member?.role || "seller"))}</div></div>
        </div>
        <div className="list">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="li" style={{ minHeight: 62 }}>
              <span style={{ color: "var(--brand)" }}>{n.icon}</span>
              <span className="t1 grow">{n.label}</span>
              <span className="faint">›</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
