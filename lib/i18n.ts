import kaa from "@/locales/kaa.json";
import uz from "@/locales/uz.json";
import ru from "@/locales/ru.json";
import en from "@/locales/en.json";

export const LANGS = ["kaa", "uz", "ru", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = { kaa: "Qaraqalpaqsha", uz: "O'zbekcha", ru: "Русский", en: "English" };

const dicts: Record<Lang, Record<string, string>> = { kaa, uz, ru, en } as any;

export function normLang(l: string | null | undefined): Lang {
  return (LANGS as readonly string[]).includes(String(l)) ? (l as Lang) : "kaa";
}

export function t(lang: string | null | undefined, key: string, vars?: Record<string, string | number>): string {
  const L = normLang(lang);
  let s = dicts[L][key] ?? dicts.kaa[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(String(v));
  return s;
}

export function dict(lang: string | null | undefined) {
  return dicts[normLang(lang)];
}
