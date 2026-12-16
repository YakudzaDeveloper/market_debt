"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp, api, setToken } from "./app-context";
import { IHome, IUsers, IPlus, ICash, IMenu, ITruck, IChart, IUserPlus, IHistory, ISettings, IShield, ITrash, IShop } from "./icons";
import { Spinner, Banner } from "./ui";
import { LANGS, LANG_NAMES } from "@/lib/i18n";
import { fmtDate } from "@/lib/dates";

export function LangPicker({ onDone }: { onDone?: () => void }) {
  const { setLang, t } = useApp();
  return (
    <div className="main" style={{ paddingTop: 40 }}>
      <div className="center">
        <div className="logo" style={{ width: 64, height: 64, fontSize: 28, margin: "0 auto" }}>Q</div>
        <h1 style={{ fontSize: "1.5rem", margin: "16px 0 6px" }}>{t("app.name")}</h1>
        <p className="muted">Tildi tańlań · Tilni tanlang · Выберите язык · Choose language</p>
      </div>
      <div className="stack mt16">
        {LANGS.map((l) => (
          <button key={l} className="btn big block" onClick={async () => { await setLang(l); onDone?.(); }}>
            {LANG_NAMES[l]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Onboarding() {
  const { t, me, reload, toast, errMsg } = useApp();
  const [f, setF] = useState({ name: "", ownerName: me?.user.name || "", phone: me?.user.phone ? "+" + me.user.phone : "", address: "" });
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div className="main" style={{ paddingTop: 24 }}>
      <div className="center">
        <div className="logo" style={{ width: 64, height: 64, fontSize: 28, margin: "0 auto" }}><IShop /></div>
        <h1 style={{ fontSize: "1.45rem", margin: "14px 0 6px" }}>{t("onb.title")}</h1>
        <p className="muted">{t("onb.sub", { days: 14 })}</p>
      </div>
      <form
        className="stack mt16"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await api("/api/shops", { body: f });
            toast(t("onb.done"));
            await reload();
            router.replace("/app");
          } catch (er) {
            toast(errMsg(er), true);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="f">{t("onb.shop_name")}<input className="input" required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t("onb.shop_ph")} /></label>
        <label className="f">{t("onb.owner_name")}<input className="input" value={f.ownerName} onChange={(e) => setF({ ...f, ownerName: e.target.value })} /></label>
        <label className="f">{t("f.phone")}<input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+998 90 123 45 67" /></label>
        <label className="f">{t("onb.address")}<input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder={t("onb.address_ph")} /></label>
        <button className="btn primary big block" disabled={busy}>{t("onb.create")}</button>
        <Banner kind="info">{t("onb.seller_hint")}</Banner>
        {me?.isSuper && <Link className="btn block" href="/admin">⚙️ {t("nav.admin")}</Link>}
      </form>
    </div>
  );
}

export function useNav() {
  const { me, t } = useApp();
  const owner = me?.member?.role === "owner";
  const p = me?.member?.perms;
  const items = [
    { href: "/app", label: t("nav.home"), icon: <IHome />, show: true },
    { href: "/app/customers", label: t("nav.customers"), icon: <IUsers />, show: true },
    { href: "/app/debt", label: t("nav.new_debt"), icon: <IPlus />, show: true },
    { href: "/app/pay", label: t("nav.pay"), icon: <ICash />, show: !!p?.payments },
    { href: "/app/suppliers", label: t("nav.suppliers"), icon: <ITruck />, show: !!p?.suppliers },
    { href: "/app/reports", label: t("nav.reports"), icon: <IChart />, show: !!p?.reports },
    { href: "/app/sellers", label: t("nav.sellers"), icon: <IUserPlus />, show: owner },
    { href: "/app/log", label: t("nav.log"), icon: <IHistory />, show: owner },
    { href: "/app/trash", label: t("nav.trash"), icon: <ITrash />, show: !!p?.delete },
    { href: "/app/settings", label: t("nav.settings"), icon: <ISettings />, show: true },
    { href: "/admin", label: t("nav.admin"), icon: <IShield />, show: !!me?.isSuper },
  ];
  return items.filter((i) => i.show);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { me, loading, error, t, inTelegram, lang } = useApp();
  const path = usePathname();
  const router = useRouter();
  const nav = useNav();
  const [langChosen, setLangChosen] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && !inTelegram) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, [inTelegram]);

  useEffect(() => {
    if (error === "unauthorized") {
      setToken("");
      router.replace(window.Telegram?.WebApp?.initData ? "/tg?next=" + encodeURIComponent(path) : "/login");
    }
  }, [error, router, path]);

  useEffect(() => {
    if (me && !me.user.lang) setLangChosen(false);
  }, [me]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (loading || (error === "unauthorized")) return <Spinner />;
  if (error)
    return (
      <div className="main">
        <Banner kind="err">{t("err." + error) !== "err." + error ? t("err." + error) : t("err.generic")}</Banner>
        <button className="btn block mt16" onClick={() => location.reload()}>{t("c.retry")}</button>
      </div>
    );
  if (!me) return <Spinner />;
  if (!langChosen) return <LangPicker onDone={() => setLangChosen(true)} />;
  if (!me.shop) return <Onboarding />;
  if (me.shop.blocked)
    return (
      <div className="main">
        <Banner kind="err">{t("sub.blocked")}</Banner>
        {me.global.support && <p className="mt16">{t("sub.support")}: <b>{me.global.support}</b></p>}
      </div>
    );

  const isOn = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  const tabs = [nav.find((n) => n.href === "/app")!, nav.find((n) => n.href === "/app/customers")!, null, nav.find((n) => n.href === "/app/pay"), { href: "/app/more", label: t("nav.more"), icon: <IMenu /> }];

  return (
    <div className="shell withside">
      <nav className="side no-print">
        <div className="brand"><span className="logo">Q</span><span className="ellipsis">{t("app.name")}</span></div>
        <div className="small muted" style={{ padding: "0 14px 10px" }}>{me.shop.name}</div>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className={isOn(n.href) ? "on" : ""}>{n.icon}{n.label}</Link>
        ))}
      </nav>
      {me.shop.readOnly && (
        <div className="main no-print" style={{ paddingBottom: 0 }}>
          <Banner kind="err">
            <b>{t("sub.expired_title")}</b>
            <div className="small">{t("sub.expired_text")}</div>
            {me.global.payInfo && <div className="small mt8">{me.global.payInfo}</div>}
            {me.global.support && <div className="small">{t("sub.support")}: {me.global.support}</div>}
          </Banner>
        </div>
      )}
      {!me.shop.readOnly && me.shop.daysLeft <= 3 && me.member?.role === "owner" && (
        <div className="main no-print" style={{ paddingBottom: 0 }}>
          <Banner kind="warn">{t("sub.soon", { date: fmtDate(me.shop.paid_until), days: me.shop.daysLeft })}</Banner>
        </div>
      )}
      {children}
      <nav className="tabbar no-print">
        {tabs.map((tb, i) =>
          tb === null ? (
            <Link key="plus" href="/app/debt" className="tab plus" aria-label={t("nav.new_debt")}>
              <span className="plusbtn"><IPlus /></span>
              <span>{t("nav.debt_short")}</span>
            </Link>
          ) : tb ? (
            <Link key={tb.href} href={tb.href} className={"tab" + (isOn(tb.href) ? " on" : "")}>{tb.icon}<span>{tb.label}</span></Link>
          ) : (
            <span key={i} />
          )
        )}
      </nav>
    </div>
  );
}
