"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { t as tt, normLang, Lang } from "@/lib/i18n";

export class ApiError extends Error {
  constructor(public status: number, public code: string, public data?: any) {
    super(code);
  }
}

export function getToken() {
  try {
    return localStorage.getItem("qd_token") || "";
  } catch {
    return "";
  }
}
export function setToken(tok: string) {
  try {
    if (tok) localStorage.setItem("qd_token", tok);
    else localStorage.removeItem("qd_token");
  } catch {}
}

export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const tok = getToken();
  if (tok) headers.authorization = "Bearer " + tok;
  try {
    const sh = localStorage.getItem("qd_shop");
    if (sh) headers["x-shop"] = sh;
  } catch {}
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  let r: Response;
  try {
    r = await fetch(path, { method: opts.method || (opts.body !== undefined ? "POST" : "GET"), headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, credentials: "include" });
  } catch {
    throw new ApiError(0, "network");
  }
  let data: any = null;
  try {
    data = await r.json();
  } catch {}
  if (!r.ok) throw new ApiError(r.status, data?.error || "server", data);
  return data as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  const headers: Record<string, string> = {};
  const tok = getToken();
  if (tok) headers.authorization = "Bearer " + tok;
  try {
    const sh = localStorage.getItem("qd_shop");
    if (sh) headers["x-shop"] = sh;
  } catch {}
  const r = await fetch(path, { headers, credentials: "include" });
  if (!r.ok) throw new ApiError(r.status, "server");
  return r.blob();
}

export type Me = {
  user: { id: number; tg_id: number | null; phone: string | null; name: string | null; lang: string | null };
  isSuper: boolean;
  shop: null | { id: number; name: string; paid_until: string; blocked: boolean; settings: any; readOnly: boolean; expired: boolean; daysLeft: number };
  member: null | { id: number; role: "owner" | "seller"; perms: { delete: boolean; edit: boolean; reports: boolean; payments: boolean; customers: boolean; suppliers: boolean } };
  shops: { id: number; name: string; role: string }[];
  global: { support: string; payInfo: string; price: number };
  bot: string;
};

type Ctx = {
  me: Me | null;
  loading: boolean;
  error: string | null;
  lang: Lang;
  t: (key: string, vars?: Record<string, string | number>) => string;
  setLang: (l: string) => Promise<void>;
  reload: () => Promise<void>;
  toast: (msg: string, err?: boolean) => void;
  errMsg: (e: any) => string;
  theme: string;
  setTheme: (th: string) => void;
  inTelegram: boolean;
};

const C = createContext<Ctx>(null as any);
export const useApp = () => useContext(C);

declare global {
  interface Window {
    Telegram?: any;
  }
}

export function applyTheme(pref: string) {
  const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : null;
  let mode = pref;
  if (pref === "auto") {
    if (tg?.initData) mode = tg.colorScheme === "dark" ? "dark" : "light";
    else mode = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = mode;
  try {
    if (tg?.initData) {
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
      tg.setHeaderColor?.(bg);
      tg.setBackgroundColor?.(bg);
      tg.setBottomBarColor?.(bg);
    }
  } catch {}
}

export function AppProvider({ children, requireAuth = true }: { children: React.ReactNode; requireAuth?: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLangS] = useState<Lang>("kaa");
  const [toastS, setToastS] = useState<{ msg: string; err?: boolean } | null>(null);
  const [theme, setThemeS] = useState("auto");
  const [inTelegram, setInTg] = useState(false);

  useEffect(() => {
    let l: string | null = null;
    try {
      l = localStorage.getItem("qd_lang");
      setThemeS(localStorage.getItem("qd_theme") || "auto");
    } catch {}
    if (l) setLangS(normLang(l));
    setInTg(!!window.Telegram?.WebApp?.initData);
  }, []);

  useEffect(() => {
    applyTheme(theme);
    const tg = window.Telegram?.WebApp;
    const h = () => applyTheme(theme);
    tg?.onEvent?.("themeChanged", h);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", h);
    return () => {
      tg?.offEvent?.("themeChanged", h);
      mq?.removeEventListener?.("change", h);
    };
  }, [theme]);

  const reload = useCallback(async () => {
    if (!requireAuth) {
      setLoading(false);
      return;
    }
    try {
      const m = await api<Me>("/api/me");
      setMe(m);
      if (m.user.lang) {
        setLangS(normLang(m.user.lang));
        try { localStorage.setItem("qd_lang", m.user.lang); } catch {}
      }
      if (m.shop) try { localStorage.setItem("qd_shop", String(m.shop.id)); } catch {}
      setError(null);
    } catch (e: any) {
      setError(e?.code || "error");
    } finally {
      setLoading(false);
    }
  }, [requireAuth]);

  useEffect(() => {
    reload();
  }, [reload]);

  const t = useCallback((k: string, v?: Record<string, string | number>) => tt(lang, k, v), [lang]);
  const toast = useCallback((msg: string, err?: boolean) => {
    setToastS({ msg, err });
    try {
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.(err ? "error" : "success");
    } catch {}
    setTimeout(() => setToastS(null), 2600);
  }, []);
  const errMsg = useCallback(
    (e: any) => {
      const code = e?.code || e?.message || "generic";
      const s = tt(lang, "err." + code);
      return s === "err." + code ? tt(lang, "err.generic") : s;
    },
    [lang]
  );
  const setLang = useCallback(
    async (l: string) => {
      const L = normLang(l);
      setLangS(L);
      try { localStorage.setItem("qd_lang", L); } catch {}
      if (me) {
        try {
          await api("/api/me", { method: "PATCH", body: { lang: L } });
          setMe({ ...me, user: { ...me.user, lang: L } });
        } catch {}
      }
    },
    [me]
  );
  const setTheme = useCallback((th: string) => {
    setThemeS(th);
    try { localStorage.setItem("qd_theme", th); } catch {}
  }, []);

  const value = useMemo(
    () => ({ me, loading, error, lang, t, setLang, reload, toast, errMsg, theme, setTheme, inTelegram }),
    [me, loading, error, lang, t, setLang, reload, toast, errMsg, theme, setTheme, inTelegram]
  );
  return (
    <C.Provider value={value}>
      {children}
      {toastS && <div className={"toast" + (toastS.err ? " err" : "")}>{toastS.msg}</div>}
    </C.Provider>
  );
}
