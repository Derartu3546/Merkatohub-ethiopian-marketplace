import { getLang } from "../i18n/index.js";

const LOCALES = { en: "en-GB", am: "am-ET", om: "om-ET" };

export const money = (value, currency = "ETB") =>
  `${currency} ${Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(LOCALES[getLang()] ?? "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });