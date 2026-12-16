"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useApp, apiBlob } from "./app-context";
import { fmtMoney, groupNum, currencyLabel } from "@/lib/money";
import { IBack, IAlert, IInfo, ICheck } from "./icons";
import qrcode from "qrcode-generator";

export function Money({ v, cur = "UZS", className = "" }: { v: number; cur?: string; className?: string }) {
  const { lang } = useApp();
  return <span className={"num " + className}>{fmtMoney(Number(v) || 0, cur, lang)}</span>;
}

/** Balans (so'm + $) */
export function Bal({ uzs, usd, className = "" }: { uzs: number; usd?: number; className?: string }) {
  const { lang } = useApp();
  const parts: string[] = [];
  if (Number(uzs) || !Number(usd)) parts.push(fmtMoney(Number(uzs) || 0, "UZS", lang));
  if (Number(usd)) parts.push(fmtMoney(Number(usd), "USD", lang));
  return <span className={"num " + className}>{parts.join(" + ")}</span>;
}

export function MoneyInput({ value, onChange, cur = "UZS", autoFocus, placeholder = "0", id }: { value: number; onChange: (n: number) => void; cur?: string; autoFocus?: boolean; placeholder?: string; id?: string }) {
  const { lang } = useApp();
  const [txt, setTxt] = useState(value ? groupNum(value, cur === "USD" ? 2 : 0) : "");
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      setTxt(value ? groupNum(value, cur === "USD" ? 2 : 0) : "");
      last.current = value;
    }
  }, [value, cur]);
  return (
    <div className="money-input">
      <input
        id={id}
        className="input"
        inputMode={cur === "USD" ? "decimal" : "numeric"}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={txt}
        onChange={(e) => {
          let raw = e.target.value.replace(/[^\d.,]/g, "").replace(",", ".");
          if (cur !== "USD") raw = raw.replace(/\./g, "");
          const [i, f] = raw.split(".");
          const intPart = (i || "").replace(/^0+(?=\d)/, "").slice(0, 13);
          const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
          const shown = f !== undefined && cur === "USD" ? grouped + "." + f.slice(0, 2) : grouped;
          setTxt(shown);
          const n = Number(intPart + (f !== undefined && cur === "USD" ? "." + f.slice(0, 2) : "")) || 0;
          last.current = n;
          onChange(n);
        }}
      />
      <span className="cur">{currencyLabel(cur, lang)}</span>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grab" />
        {title && <h2>{title}</h2>}
        {children}
      </div>
    </div>
  );
}

export function useConfirm() {
  const { t } = useApp();
  const [st, setSt] = useState<{ text: string; danger?: boolean; ok?: string; resolve: (v: boolean) => void } | null>(null);
  const ask = useCallback((text: string, opts: { danger?: boolean; ok?: string } = {}) => new Promise<boolean>((resolve) => setSt({ text, resolve, ...opts })), []);
  const el = (
    <Sheet open={!!st} onClose={() => { st?.resolve(false); setSt(null); }}>
      <p style={{ fontSize: "1.1rem", fontWeight: 600, margin: "4px 0 18px" }}>{st?.text}</p>
      <div className="grid2">
        <button className="btn big" onClick={() => { st?.resolve(false); setSt(null); }}>{t("c.cancel")}</button>
        <button className={"btn big " + (st?.danger ? "debtb" : "primary")} onClick={() => { st?.resolve(true); setSt(null); }}>{st?.ok || t("c.yes")}</button>
      </div>
    </Sheet>
  );
  return [el, ask] as const;
}

export function Topbar({ title, back, right }: { title: string; back?: boolean | string; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="topbar no-print">
      {back && (
        <button className="iconbtn" aria-label="back" onClick={() => (typeof back === "string" ? router.push(back) : history.length > 1 ? router.back() : router.push("/app"))}>
          <IBack />
        </button>
      )}
      <h1 className="grow ellipsis">{title}</h1>
      {right}
    </div>
  );
}

export function trustOf(c: { trust_manual?: string | null; trust_auto?: string; trust?: string }) {
  return (c.trust || c.trust_manual || c.trust_auto || "green") as "green" | "yellow" | "red";
}

export function TrustBadge({ trust }: { trust: string }) {
  const { t } = useApp();
  return <span className={"badge " + trust}>● {t("trust." + trust)}</span>;
}

export function Avatar({ name, photoId, trust, size = 46 }: { name: string; photoId?: number | null; trust?: string; size?: number }) {
  const initials = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="avatar-wrap">
      <div className="avatar" style={{ width: size, height: size }}>
        {photoId ? <AuthImg id={photoId} alt={name} /> : initials}
      </div>
      {trust && <span className={"dot " + trust} />}
    </div>
  );
}

export function AuthImg({ id, alt = "", style }: { id: number; alt?: string; style?: React.CSSProperties }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let off = false;
    apiBlob("/api/images/" + id)
      .then((b) => {
        if (off) return;
        url = URL.createObjectURL(b);
        setSrc(url);
      })
      .catch(() => {});
    return () => {
      off = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt} style={style} /> : null;
}

export function Banner({ kind = "info", children }: { kind?: "info" | "warn" | "err" | "ok"; children: React.ReactNode }) {
  return (
    <div className={"banner " + kind}>
      {kind === "ok" ? <ICheck /> : kind === "info" ? <IInfo /> : <IAlert />}
      <div className="grow">{children}</div>
    </div>
  );
}

export function Spinner() {
  return <div className="spin" />;
}

export function Empty({ icon, text, children }: { icon?: React.ReactNode; text: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      {icon}
      <div className="mt8">{text}</div>
      {children && <div className="mt16">{children}</div>}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="switch">
      <span className="grow">
        <span style={{ fontWeight: 600 }}>{label}</span>
        {hint && <span className="small muted" style={{ display: "block" }}>{hint}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="tg" />
    </label>
  );
}

export function QR({ text }: { text: string }) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return <div className="qr" dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) }} />;
}

export async function copyText(s: string) {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = s;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** Rasmni brauzerda siqadi (sekin internet uchun): max 900px, JPEG ~0.72 */
export function compressImage(file: File, max = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function useDebounced<T>(v: T, ms = 250) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => setD(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return d;
}

export function openTelegramLink(url: string) {
  const tg = window.Telegram?.WebApp;
  if (tg?.initData && url.startsWith("https://t.me/")) tg.openTelegramLink(url);
  else window.open(url, "_blank");
}
export function openLink(url: string) {
  const tg = window.Telegram?.WebApp;
  if (tg?.initData) tg.openLink(url);
  else window.open(url, "_blank");
}
