import en from "./en.js";
import am from "./am.js";
import om from "./om.js";

export const DICTS = { en, am, om };

export const LANGUAGES = [
  { code: "en", label: "English", short: "EN" },
  { code: "am", label: "አማርኛ", short: "አማ" },
  { code: "om", label: "Afaan Oromoo", short: "OM" }
];

let current = "en";
try {
  const saved = localStorage.getItem("lang");
  if (saved && DICTS[saved]) current = saved;
} catch { /* storage unavailable */ }

export const getLang = () => current;
export const setCurrentLang = (code) => { if (DICTS[code]) current = code; };
export const hasKey = (key) => key in DICTS[current] || key in en;

export function translate(key, vars) {
  let text = DICTS[current][key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, v);
  return text;
}