import { useEffect, useState } from "react";
import { useI18n } from "../../context/I18nContext.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { inputClass } from "../ui/Field.jsx";
import Icon from "../ui/Icon.jsx";

export default function SearchBar({ value, onChange }) {
  const { t } = useI18n();
  const [text, setText] = useState(value);
  const debounced = useDebounce(text, 400);

  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    if (debounced !== value) onChange(debounced.trim());
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div role="search" className="relative">
      <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        aria-label={t("shop.search_label")}
        placeholder={t("shop.search_placeholder")}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={`${inputClass} rounded-full py-3.5 pl-12 pr-4 text-base shadow-sm`}
      />
    </div>
  );
}