"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "./app-context";
import { fmtMoney } from "@/lib/money";

export function useCompact() {
  const { t } = useApp();
  return (n: number) => {
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + " " + t("c.bln");
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + " " + t("c.mln");
    if (a >= 1e3) return Math.round(n / 1e3) + " " + t("c.k");
    return String(Math.round(n));
  };
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const m = v / p;
  const s = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
  return s * p;
}

/** Oylar bo'yicha: berilgan nasiya va qaytgan pul (guruhlangan ustunlar). */
export function MonthlyBars({ data }: { data: { ym: string; given: number; returned: number }[] }) {
  const { t, lang } = useApp();
  const compact = useCompact();
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(340);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 340));
    ro.observe(el);
    setW(el.clientWidth || 340);
    return () => ro.disconnect();
  }, []);
  const W = Math.max(260, w), H = 220, L = 50, B = 28, T = 10;
  const max = niceMax(Math.max(1, ...data.map((d) => Math.max(Number(d.given), Number(d.returned)))));
  const gw = (W - L) / data.length;
  const bw = Math.min(30, (gw - 18) / 2);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, 0.5, 1].map((k) => k * max);
  const mon = (ym: string) => t("month." + Number(ym.slice(5, 7)));
  const bar = (x: number, v: number, color: string) => {
    const top = y(Number(v));
    const h = Math.max(0, H - B - top);
    if (h < 1) return null;
    const r = Math.min(4, h, bw / 2);
    return <path d={`M${x},${H - B} V${top + r} q0,-${r} ${r},-${r} H${x + bw - r} q${r},0 ${r},${r} V${H - B} Z`} fill={color} />;
  };
  return (
    <div className="chart" ref={ref}>
      <div className="legend">
        <span><i style={{ background: "var(--series-1)" }} />{t("dash.given")}</span>
        <span><i style={{ background: "var(--series-2)" }} />{t("dash.returned")}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={t("dash.monthly")}>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={i === 0 ? "var(--axis)" : "var(--grid)"} strokeWidth="1" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--ink-3)">{compact(v)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x0 = L + i * gw + (gw - (bw * 2 + 2)) / 2;
          return (
            <g key={d.ym} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)} style={{ cursor: "pointer" }}>
              <rect x={L + i * gw} y={T} width={gw} height={H - T - B} fill={hover === i ? "var(--surface-2)" : "transparent"} />
              {bar(x0, d.given, "var(--series-1)")}
              {bar(x0 + bw + 2, d.returned, "var(--series-2)")}
              <text x={L + i * gw + gw / 2} y={H - 8} textAnchor="middle" fontSize="12.5" fill="var(--ink-2)">{mon(d.ym)}</text>
            </g>
          );
        })}
      </svg>
      {hover !== null && data[hover] && (
        <div className="tip" style={{ left: `${((L + hover * gw + gw / 2) / W) * 100}%`, top: 34 }}>
          <b>{mon(data[hover].ym)} {data[hover].ym.slice(0, 4)}</b>
          <div>{t("dash.given")}: {fmtMoney(Number(data[hover].given), "UZS", lang)}</div>
          <div>{t("dash.returned")}: {fmtMoney(Number(data[hover].returned), "UZS", lang)}</div>
        </div>
      )}
      <table className="hide"><tbody>{data.map((d) => <tr key={d.ym}><td>{d.ym}</td><td>{d.given}</td><td>{d.returned}</td></tr>)}</tbody></table>
    </div>
  );
}

/** Qarzlarning muddati bo'yicha bo'linishi (holat ranglari + yozuv). */
export function AgingBars({ aging }: { aging: { ontime: number; d30: number; d60: number; d90: number } }) {
  const { t, lang } = useApp();
  const rows = [
    { k: "ontime", label: t("aging.ontime"), color: "#0aac23", icon: "✓" },
    { k: "d30", label: t("aging.d30"), color: "#fbb315", icon: "!" },
    { k: "d60", label: t("aging.d60"), color: "#f18a59", icon: "!!" },
    { k: "d90", label: t("aging.d90"), color: "#dc3c3d", icon: "⚠" },
  ];
  const max = Math.max(1, ...rows.map((r) => Number((aging as any)[r.k])));
  const total = rows.reduce((s, r) => s + Number((aging as any)[r.k]), 0) || 1;
  return (
    <div>
      {rows.map((r) => {
        const v = Number((aging as any)[r.k]);
        return (
          <div className="hbar" key={r.k} title={fmtMoney(v, "UZS", lang)}>
            <span className="small" style={{ fontWeight: 600 }}>{r.icon} {r.label}</span>
            <div className="track"><div className="bar" style={{ width: `${(v / max) * 100}%`, background: r.color }} /></div>
            <span className="small num bold" style={{ textAlign: "right" }}>{fmtMoney(v, "UZS", lang)}<span className="faint"> · {Math.round((v / total) * 100)}%</span></span>
          </div>
        );
      })}
    </div>
  );
}

export function TopDebtors({ rows }: { rows: { id: number; name: string; rest: number; trust: string }[] }) {
  const { lang } = useApp();
  const max = Math.max(1, ...rows.map((r) => Number(r.rest)));
  return (
    <div>
      {rows.map((r, i) => (
        <Link href={`/app/customers/${r.id}`} key={r.id} className="hbar" style={{ color: "inherit" }}>
          <span className="small ellipsis" style={{ fontWeight: 600 }}>{i + 1}. {r.name}</span>
          <div className="track"><div className="bar" style={{ width: `${(Number(r.rest) / max) * 100}%`, background: "var(--series-1)" }} /></div>
          <span className="small num bold">{fmtMoney(Number(r.rest), "UZS", lang)}</span>
        </Link>
      ))}
    </div>
  );
}
