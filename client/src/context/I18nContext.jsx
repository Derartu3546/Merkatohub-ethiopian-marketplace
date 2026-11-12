import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getLang, setCurrentLang, translate } from "../i18n/index.js";

const Ctx = createContext(null);
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(getLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("lang", lang); } catch { /* storage unavailable */ }
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang: (code) => { setCurrentLang(code); setLangState(code); },
      t: translate
    }),
    [lang]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}