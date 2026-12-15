import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "id";

export const LANGS: Lang[] = ["en", "id"];

const LOCALES: Record<Lang, string> = { en: "en-GB", id: "id-ID" };

// The ID dictionary must have exactly the EN keys and signatures, so a missing key fails tsc.
export const defineText = <T,>(en: T, id: NoInfer<T>): Record<Lang, T> => ({ en, id });

interface LangState {
  lang: Lang;
  locale: string;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangState | null>(null);

const readSaved = (): Lang => (localStorage.getItem("lang") === "id" ? "id" : "en");

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readSaved);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  return <LangContext.Provider value={{ lang, locale: LOCALES[lang], setLang }}>{children}</LangContext.Provider>;
}

export function useI18n(): LangState {
  const state = useContext(LangContext);
  if (!state) throw new Error("useI18n needs LangProvider");
  return state;
}

export const fmtNum = (value: number, locale: string, digits = 1) =>
  value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const useText = <T,>(dict: Record<Lang, T>): T => dict[useI18n().lang];
