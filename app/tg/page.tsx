"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setToken, applyTheme } from "@/components/app-context";

/** Telegram Mini App kirish nuqtasi: initData serverda tekshiriladi. */
function Inner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [err, setErr] = useState("");
  useEffect(() => {
    let tries = 0;
    const go = async () => {
      const tg = window.Telegram?.WebApp;
      if (!tg) {
        if (tries++ < 40) return setTimeout(go, 100);
        router.replace("/login");
        return;
      }
      if (!tg.initData) {
        router.replace("/login");
        return;
      }
      try {
        tg.ready();
        tg.expand();
        try { tg.disableVerticalSwipes?.(); } catch {}
        applyTheme(localStorage.getItem("qd_theme") || "auto");
        const r = await fetch("/api/auth/tg", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData: tg.initData }), credentials: "include" });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "auth");
        setToken(j.token);
        let next = sp.get("next") || tg.initDataUnsafe?.start_param || "/app";
        if (!String(next).startsWith("/")) next = "/app";
        router.replace(next);
      } catch (e: any) {
        setErr(String(e?.message || e));
      }
    };
    go();
  }, [router, sp]);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", flexDirection: "column", gap: 16 }}>
      <div className="logo" style={{ width: 64, height: 64, fontSize: 30 }}>Q</div>
      {err ? <div className="banner err" style={{ maxWidth: 320 }}>Qátelik / Xatolik: {err}. <button className="btn sm" onClick={() => location.reload()}>↻</button></div> : <div className="spin" style={{ margin: 0 }} />}
    </div>
  );
}
export default function Page() {
  return <Suspense><Inner /></Suspense>;
}
