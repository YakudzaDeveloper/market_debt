"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp, api, setToken } from "@/components/app-context";
import { Topbar, Spinner, Switch, Banner, useConfirm } from "@/components/ui";
import { IGlobe, IMoon, ILogout, IShop } from "@/components/icons";
import { LANGS, LANG_NAMES } from "@/lib/i18n";
import { fmtDate } from "@/lib/dates";

export default function Settings() {
  const { t, me, lang, setLang, theme, setTheme, toast, errMsg, reload, inTelegram } = useApp();
  const owner = me?.member?.role === "owner";
  const router = useRouter();
  const [confirmEl, ask] = useConfirm();
  return (
    <>
      <Topbar title={t("nav.settings")} back="/app/more" />
      <div className="main stack">
        <div className="card">
          <h2><IGlobe className="" /> {t("set.lang")}</h2>
          <div className="chips">{LANGS.map((l) => <button key={l} className={"chip" + (lang === l ? " on" : "")} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>)}</div>
        </div>
        <div className="card">
          <h2><IMoon className="" /> {t("set.theme")}</h2>
          <div className="seg">
            {["auto", "light", "dark"].map((th) => <button key={th} className={theme === th ? "on" : ""} onClick={() => setTheme(th)}>{t("theme." + th)}</button>)}
          </div>
          {inTelegram && <div className="tiny faint mt8">{t("set.theme_tg")}</div>}
        </div>

        {me && me.shops.length > 1 && (
          <div className="card" id="shops">
            <h2><IShop className="" /> {t("set.shops")}</h2>
            <div className="stack s8">
              {me.shops.map((s) => (
                <button key={s.id} className={"btn block " + (s.id === me.shop?.id ? "primary" : "")} onClick={async () => {
                  localStorage.setItem("qd_shop", String(s.id));
                  await api("/api/shop/select", { body: { shopId: s.id } });
                  await reload();
                  router.push("/app");
                }}>{s.name} · {t("role." + s.role)}</button>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h2>{t("set.sub")}</h2>
          <div className="kv"><span>{t("set.paid_until")}</span><b>{fmtDate(me?.shop?.paid_until)}</b></div>
          <div className="kv"><span>{t("set.price")}</span><b>{(me?.global.price || 0).toLocaleString("ru-RU").replace(/,/g, " ")} {t("cur.uzs_short")} / {t("set.month")}</b></div>
          {me?.global.payInfo && <Banner kind="info"><div style={{ whiteSpace: "pre-wrap" }}>{me.global.payInfo}</div></Banner>}
          {me?.global.support && <div className="kv"><span>{t("sub.support")}</span><b>{me.global.support}</b></div>}
        </div>

        {owner && <ShopSettings />}

        <button className="btn block danger" onClick={async () => {
          if (!(await ask(t("set.logout_q")))) return;
          await api("/api/auth/logout", { body: {} }).catch(() => {});
          setToken("");
          localStorage.removeItem("qd_shop");
          if (inTelegram) window.Telegram?.WebApp?.close?.(); else location.href = "/login";
        }}><ILogout />{t("set.logout")}</button>
        <div className="tiny faint center">{t("app.name")} · v1.0 · {me?.user.name} {me?.user.phone ? "· +" + me.user.phone : ""}</div>
      </div>
      {confirmEl}
    </>
  );
}

function ShopSettings() {
  const { t, toast, errMsg, reload, me } = useApp();
  const [d, setD] = useState<any>(null);
  const [tplLang, setTplLang] = useState("kaa");
  const [busy, setBusy] = useState(false);
  const [confirmEl, ask] = useConfirm();
  useEffect(() => {
    api("/api/shop/settings").then((r) => {
      const tpls: any = {};
      for (const l of LANGS) tpls[l] = { ...r.defaults[l], ...(r.shop.settings?.templates?.[l] || {}) };
      setD({ name: r.shop.name, address: r.shop.address || "", phone: r.shop.phone ? "+" + r.shop.phone : "", usd: !!r.shop.settings?.usd, digest: r.shop.settings?.digest !== false, reminders: r.reminders, templates: tpls, defaults: r.defaults, demo: !!r.shop.settings?.demoLoaded });
    }).catch((e) => toast(errMsg(e), true));
  }, [toast, errMsg]);
  if (!d) return <Spinner />;
  const ro = me?.shop?.readOnly;
  const set = (k: string, v: any) => setD({ ...d, [k]: v });
  const r = d.reminders;
  const setR = (k: string, v: any) => set("reminders", { ...r, [k]: v });
  const save = async () => {
    setBusy(true);
    try {
      await api("/api/shop/settings", { method: "PATCH", body: { name: d.name, address: d.address, phone: d.phone, usd: d.usd, digest: d.digest, reminders: d.reminders, templates: d.templates } });
      toast(t("c.saved"));
      reload();
    } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
  };
  return (
    <>
      <div className="card stack">
        <h2 style={{ marginBottom: 0 }}><IShop className="" /> {t("set.shop")}</h2>
        <label className="f">{t("onb.shop_name")}<input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} /></label>
        <label className="f">{t("f.phone")}<input className="input" inputMode="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} /></label>
        <label className="f">{t("onb.address")}<input className="input" value={d.address} onChange={(e) => set("address", e.target.value)} /></label>
        <Switch label={t("set.usd")} hint={t("set.usd_hint")} checked={d.usd} onChange={(v) => set("usd", v)} />
        <Switch label={t("set.digest")} hint={t("set.digest_hint")} checked={d.digest} onChange={(v) => set("digest", v)} />
      </div>

      <div className="card stack">
        <h2 style={{ marginBottom: 0 }}>🔔 {t("set.reminders")}</h2>
        <Switch label={t("set.rem_on")} hint={t("set.rem_hint")} checked={r.enabled} onChange={(v) => setR("enabled", v)} />
        {r.enabled && (
          <>
            <div className="small bold muted">{t("set.rem_before")}</div>
            <div className="chips">
              {[7, 5, 3, 2, 1].map((n) => (
                <button key={n} className={"chip sm" + (r.before.includes(n) ? " on" : "")} onClick={() => setR("before", r.before.includes(n) ? r.before.filter((x: number) => x !== n) : [...r.before, n].sort((a: number, b: number) => b - a))}>
                  {t("set.days_before", { n })}
                </button>
              ))}
            </div>
            <Switch label={t("set.rem_onday")} checked={r.onDay} onChange={(v) => setR("onDay", v)} />
            <div className="small bold muted">{t("set.rem_overdue")}</div>
            <div className="chips">
              {[0, 1, 2, 3, 5, 7].map((n) => (
                <button key={n} className={"chip sm" + (r.overdueEvery === n ? " on" : "")} onClick={() => setR("overdueEvery", n)}>{n === 0 ? t("c.off") : t("set.every_n", { n })}</button>
              ))}
            </div>
            <div className="tiny faint">{t("set.quiet")}</div>
          </>
        )}
      </div>

      <div className="card stack">
        <h2 style={{ marginBottom: 0 }}>✉️ {t("set.templates")}</h2>
        <p className="small muted" style={{ margin: 0 }}>{t("set.tpl_hint")}</p>
        <div className="tabs">{LANGS.map((l) => <button key={l} className={tplLang === l ? "on" : ""} onClick={() => setTplLang(l)}>{LANG_NAMES[l]}</button>)}</div>
        {(["before", "today", "overdue"] as const).map((k) => (
          <label key={k} className="f">{t("set.tpl_" + k)}
            <textarea className="input" rows={4} value={d.templates[tplLang][k]} onChange={(e) => set("templates", { ...d.templates, [tplLang]: { ...d.templates[tplLang], [k]: e.target.value } })} />
            <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => set("templates", { ...d.templates, [tplLang]: { ...d.templates[tplLang], [k]: d.defaults[tplLang][k] } })}>{t("set.tpl_reset")}</button>
          </label>
        ))}
        <div className="tiny faint">{"{name} {shop} {amount} {date} {days} {total} {phone}"}</div>
      </div>

      {!ro && <div className="sticky-bottom"><button className="btn primary big block" disabled={busy} onClick={save}>{t("c.save")}</button></div>}

      <div className="card stack">
        <h2 style={{ marginBottom: 0 }}>🧪 {t("set.demo")}</h2>
        <p className="small muted" style={{ margin: 0 }}>{t("set.demo_hint")}</p>
        {!ro && (d.demo ? (
          <button className="btn danger block" onClick={async () => {
            if (!(await ask(t("set.demo_clear_q"), { danger: true, ok: t("c.delete") }))) return;
            try { await api("/api/demo", { body: { action: "clear" } }); toast(t("c.deleted")); set("demo", false); } catch (e) { toast(errMsg(e), true); }
          }}>🗑 {t("set.demo_clear")}</button>
        ) : (
          <button className="btn block" onClick={async () => {
            try { await api("/api/demo", { body: { action: "load" } }); toast(t("c.saved")); set("demo", true); } catch (e) { toast(errMsg(e), true); }
          }}>＋ {t("set.demo_load")}</button>
        ))}
      </div>
      {confirmEl}
    </>
  );
}
