import { useRef, useState } from "react";
import { useI18n } from "../../context/I18nContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { sellerService } from "../../services/sellerService.js";
import { Spinner } from "../ui/Feedback.jsx";
import Icon from "../ui/Icon.jsx";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export default function ImageUploader({ value, onChange, max = 8 }) {
  const { t } = useI18n();
  const toast = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);

  async function addFiles(fileList) {
    const files = Array.from(fileList).slice(0, max - value.length);
    const added = [];

    for (const file of files) {
      if (!TYPES.includes(file.type)) { toast.error(`${file.name}: ${t("err.INVALID_FILE_TYPE")}`); continue; }
      if (file.size > MAX_BYTES) { toast.error(`${file.name}: ${t("err.FILE_TOO_LARGE")}`); continue; }

      setUploading((n) => n + 1);
      try { added.push(await sellerService.uploadImage(file)); }
      catch (e) { toast.error(e.message); }
      finally { setUploading((n) => n - 1); }
    }

    if (added.length) onChange([...value, ...added]);
  }

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {value.map((url, i) => (
        <div key={url} className="group relative aspect-square animate-pop overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
          <img src={url} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
          {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">{t("sp.cover")}</span>}
          <button type="button" onClick={() => onChange(value.filter((u) => u !== url))} aria-label={t("sp.remove_photo")} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-slate-900/70 text-white transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      ))}

      {Array.from({ length: uploading }, (_, i) => (
        <div key={`u${i}`} className="grid aspect-square place-items-center rounded-2xl border border-dashed border-emerald-400 text-emerald-600"><Spinner className="h-6 w-6" /></div>
      ))}

      {value.length + uploading < max && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
          className={`grid aspect-square place-items-center rounded-2xl border-2 border-dashed p-2 text-center text-xs font-semibold transition-all duration-200 ${
            dragging
              ? "scale-105 border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "border-slate-300 text-slate-500 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-emerald-400"
          }`}
        >
          <span className="flex flex-col items-center gap-1"><Icon name="upload" className="h-6 w-6" />{t("sp.drop")}</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
      />
    </div>
  );
}