import { useState } from "react";
import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";

export default function ProductGallery({ images, name }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const current = images[index];

  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
        {current ? (
          <img key={current.id} src={current.imageUrl} alt={current.altText || name} className="h-full w-full animate-fade-in object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-linear-to-br from-emerald-100 to-amber-100 text-emerald-700 dark:from-emerald-950 dark:to-slate-800 dark:text-emerald-400">
            <Icon name="bag" className="h-16 w-16" />
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((im, n) => (
            <button
              key={im.id}
              type="button"
              onClick={() => setIndex(n)}
              aria-label={t("product.show_image", { n: n + 1 })}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200 ${n === index ? "scale-105 border-emerald-500" : "border-transparent opacity-60 hover:opacity-100"}`}
            >
              <img src={im.imageUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}