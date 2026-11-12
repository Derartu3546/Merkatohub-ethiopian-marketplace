import { useState } from "react";
import { useI18n } from "../../context/I18nContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { sellerService } from "../../services/sellerService.js";
import Button from "../ui/Button.jsx";
import { Alert } from "../ui/Feedback.jsx";
import { Field, Input, Textarea, inputClass } from "../ui/Field.jsx";
import ImageUploader from "./ImageUploader.jsx";

export default function ProductForm({ categories, product, onSaved, onCancel }) {
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product ? String(product.price) : "",
    stockQuantity: product?.stockQuantity ?? 0,
    categoryId: product?.categoryId ?? categories[0]?.id ?? ""
  });
  const [images, setImages] = useState(product?.images.map((i) => i.imageUrl) ?? []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setPrice = (e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, "") });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: form.price.trim(),
      categoryId: form.categoryId,
      stockQuantity: Number(form.stockQuantity),
      images
    };
    try {
      if (product) await sellerService.updateProduct(product.id, body);
      else await sellerService.createProduct(body);
      toast.success(t("common.saved"));
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="animate-fade-up space-y-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{product ? t("sp.edit_title") : t("sp.new_title")}</h2>

      <Field label={t("sp.name")}><Input required minLength={2} maxLength={200} value={form.name} onChange={set("name")} /></Field>
      <Field label={t("sp.description")}><Textarea required rows={4} maxLength={5000} value={form.description} onChange={set("description")} /></Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label={t("sp.price")} hint={t("sp.price_hint")}>
          <Input required inputMode="decimal" pattern="\d{1,10}(\.\d{1,2})?" value={form.price} onChange={setPrice} />
        </Field>
        <Field label={t("sp.stock")}><Input required type="number" min="0" value={form.stockQuantity} onChange={set("stockQuantity")} /></Field>
        <Field label={t("sp.category")}>
          <select required value={form.categoryId} onChange={set("categoryId")} className={inputClass}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t("sp.images")}</p>
        <ImageUploader value={images} onChange={setImages} />
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("sp.images_hint")}</p>
      </div>

      <Alert>{error}</Alert>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={busy}>{product ? t("common.save") : t("sp.create")}</Button>
        <Button variant="ghost" onClick={onCancel}>{t("common.cancel")}</Button>
      </div>
    </form>
  );
}