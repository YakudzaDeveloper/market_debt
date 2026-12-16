"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppProvider, useApp, getToken } from "@/components/app-context";
import { IPlus, ICash, IBell, IChart, IShield, ITelegram, IDoc, IUsers, ICheck } from "@/components/icons";
import { LANGS, LANG_NAMES } from "@/lib/i18n";

function Landing() {
  const { t, lang, setLang } = useApp();
  const [logged, setLogged] = useState(false);
  useEffect(() => setLogged(!!getToken()), []);
  const bot = process.env.NEXT_PUBLIC_BOT_USERNAME || "QarzDapteriBot";
  const features = [
    [<IPlus key="1" />, t("land.f1"), t("land.f1d")],
    [<ICheck key="2" />, t("land.f2"), t("land.f2d")],
    [<IBell key="3" />, t("land.f3"), t("land.f3d")],
    [<ICash key="4" />, t("land.f4"), t("land.f4d")],
    [<IChart key="5" />, t("land.f5"), t("land.f5d")],
    [<IDoc key="6" />, t("land.f6"), t("land.f6d")],
    [<IUsers key="7" />, t("land.f7"), t("land.f7d")],
    [<IShield key="8" />, t("land.f8"), t("land.f8d")],
  ];
  return (
    <div className="land">
      <header className="row between">
        <div className="brand" style={{ padding: 0 }}><span className="logo">Q</span>{t("app.name")}</div>
        <select className="input" style={{ width: "auto", minHeight: 42, padding: "6px 10px", fontSize: "0.95rem" }} value={lang} onChange={(e) => setLang(e.target.value)} aria-label="language">
          {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
        </select>
      </header>
      <section className="land-hero">
        <div>
          <h1>{t("land.title")}</h1>
          <p className="lead">{t("land.lead")}</p>
          <div className="stack" style={{ maxWidth: 420 }}>
            <a className="btn primary big block" href={`https://t.me/${bot}`}><ITelegram />{t("land.cta_tg")}</a>
            <Link className="btn big block" href={logged ? "/app" : "/login"}>{logged ? t("land.open_app") : t("land.cta_web")}</Link>
          </div>
          <p className="small muted">{t("land.trial")}</p>
        </div>
        <div className="phone-mock">
          <div className="tile hero"><div className="lbl">{t("dash.total")}</div><div className="val num">12 450 000 {t("cur.uzs_short")}</div><div className="sub">{t("dash.debtors_n", { n: 38 })}</div></div>
          <div className="grid2 mt12">
            <div className="tile red"><div className="lbl">{t("dash.overdue")}</div><div className="val num" style={{ fontSize: "1.2rem" }}>870 000</div></div>
            <div className="tile orange"><div className="lbl">{t("dash.today")}</div><div className="val num" style={{ fontSize: "1.2rem" }}>1 250 000</div></div>
          </div>
          <div className="list mt12">
            {[["Ájiniyaz B.", "450 000", "green"], ["Gúlnara S.", "1 200 000", "yellow"], ["Aybek Q.", "320 000", "red"]].map(([n, v, c]) => (
              <div className="li" key={n}><div className="avatar-wrap"><div className="avatar" style={{ width: 38, height: 38 }}>{n[0]}</div><span className={"dot " + c} /></div><div className="grow t1">{n}</div><b className="num">{v}</b></div>
            ))}
          </div>
          <div className="grid2 mt12"><span className="btn debtb sm">+ {t("nav.debt_short")}</span><span className="btn payb sm">{t("nav.pay")}</span></div>
        </div>
      </section>
      <section className="features">
        {features.map(([ic, h, p], i) => (
          <div className="feature" key={i}><div className="ic">{ic}</div><h3>{h}</h3><p>{p}</p></div>
        ))}
      </section>
      <section className="card stack" style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>{t("land.how")}</h2>
        <ol className="stack s8" style={{ margin: 0, paddingLeft: 22 }}>
          <li>{t("land.s1", { bot: "@" + bot })}</li>
          <li>{t("land.s2")}</li>
          <li>{t("land.s3")}</li>
        </ol>
      </section>
      <footer className="small faint center" style={{ padding: "20px 0 40px" }}>© {new Date().getFullYear()} {t("app.name")} · Kegeyli, Qaraqalpaqstan</footer>
    </div>
  );
}

export default function Page() {
  return <AppProvider requireAuth={false}><Landing /></AppProvider>;
}
