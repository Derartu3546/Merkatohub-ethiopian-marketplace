import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";
import { money } from "../../utils/format.js";

const SLOTS = [
  "left-0 top-8 w-40 -rotate-6 sm:w-52",
  "right-0 top-0 w-40 rotate-6 sm:w-52",
  "bottom-0 left-1/4 w-44 -rotate-2 sm:w-56"
];

export default function HeroCollage({ products = [] }) {
  const { t } = useI18n();
  return (
    <div className="relative mx-auto h-80 w-full max-w-md sm:h-[27rem]" aria-hidden="true">
      {SLOTS.map((slot, i) => {
        const p = products[i];
        const image = p?.images?.[0]?.imageUrl;
        return (
          <div key={i} className={`absolute ${slot}`}>
            <div style={{ animationDelay: `${-i * 2}s` }} className="animate-float overflow-hidden rounded-3xl border border-white/60 bg-white p-2 shadow-2xl shadow-emerald-900/15 dark:border-slate-700 dark:bg-slate-900">
              <div className="aspect-4/3 overflow-hidden rounded-2xl bg-linear-to-br from-emerald-100 to-amber-100 dark:from-emerald-950 dark:to-slate-800">
                {image ? (
                  <img src={image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-emerald-600 dark:text-emerald-400"><Icon name="bag" className="h-9 w-9" /></div>
                )}
              </div>
              <div className="px-1.5 pb-1 pt-2">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{p?.name ?? t("hero.placeholder_name")}</p>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{p ? money(p.price, p.currency) : t("hero.placeholder_price")}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}