"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppProvider, useApp, api, setToken, getToken } from "@/components/app-context";
import { Banner } from "@/components/ui";
import { ITelegram } from "@/components/icons";
import { LANGS, LANG_NAMES } from "@/lib/i18n";

function Login() {
  const { t, lang, setLang, errMsg } = useApp();
  const router = useRouter();
  const [phone, setPhone] = useState("+998 ");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const bot = process.env.NEXT_PUBLIC_BOT_USERNAME || "QarzDapteriBot";
  useEffect(() => {
    if (getToken()) api("/api/me").then(() => router.replace("/app")).catch(() => {});
  }, [router]);
  return (
    <div className="main" style={{ maxWidth: 440, paddingTop: 36 }}>
      <div className="center">
        <div className="logo" style={{ width: 64, height: 64, fontSize: 30, margin: "0 auto" }}>Q</div>
        <h1 style={{ fontSize: "1.6rem", margin: "14px 0 4px" }}>{t("app.name")}</h1>
        <p className="muted" style={{ marginTop: 0 }}>{t("login.sub")}</p>
      </div>
      <div className="chips" style={{ justifyContent: "center" }}>
        {LANGS.map((l) => <button key={l} className={"chip sm" + (lang === l ? " on" : "")} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>)}
      </div>
      <div className="card stack mt16">
        <a className="btn primary big block" href={`https://t.me/${bot}?start=login`}><ITelegram />{t("login.via_tg")}</a>
        <div className="small muted center">{t("login.or")}</div>
        {step === "phone" ? (
          <form className="stack" onSubmit={async (e) => {
            e.preventDefault(); setErr(""); setBusy(true);
            try { await api("/api/auth/code/send", { body: { phone } }); setStep("code"); } catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
          }}>
            <label className="f">{t("f.phone")}<input className="input" inputMode="tel" autoFocus value={phone} onChange={(e) => setPhone(e.target.value)} style={{ fontSize: "1.3rem" }} /></label>
            <button className="btn big block" disabled={busy}>{busy ? "…" : t("login.get_code")}</button>
            <div className="tiny faint">{t("login.code_hint", { bot: "@" + bot })}</div>
          </form>
        ) : (
          <form className="stack" onSubmit={async (e) => {
            e.preventDefault(); setErr(""); setBusy(true);
            try { const r = await api("/api/auth/code/verify", { body: { phone, code } }); setToken(r.token); router.replace("/app"); } catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
          }}>
            <Banner kind="info">{t("login.code_sent")}</Banner>
            <label className="f">{t("login.code")}<input className="input" inputMode="numeric" autoFocus maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} style={{ fontSize: "1.8rem", letterSpacing: "0.3em", textAlign: "center", fontWeight: 800 }} /></label>
            <button className="btn primary big block" disabled={busy || code.length < 6}>{t("login.enter")}</button>
            <button type="button" className="btn ghost" onClick={() => setStep("phone")}>← {t("login.change_phone")}</button>
          </form>
        )}
        {err && <Banner kind="err">{err}</Banner>}
      </div>
    </div>
  );
}

export default function Page() {
  return <AppProvider requireAuth={false}><Login /></AppProvider>;
}
