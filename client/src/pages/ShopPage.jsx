import { useSearchParams } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import CategoryFilter from "../components/product/CategoryFilter.jsx";
import ProductGrid from "../components/product/ProductGrid.jsx";
import SearchBar from "../components/product/SearchBar.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { Alert, EmptyState } from "../components/ui/Feedback.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { catalogService } from "../services/catalogService.js";

export default function ShopPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const categoryId = params.get("categoryId") ?? "";
  const page = Number(params.get("page") ?? 1) || 1;

  const cats = useAsync(() => catalogService.categories(), []);
  const list = useAsync(
    () => catalogService.products({ page, limit: 12, search, categoryId }),
    [page, search, categoryId]
  );

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!("page" in next)) p.delete("page");
    setParams(p);
  }

  const products = list.data?.products ?? [];

  return (
    <Container className="animate-fade-in space-y-6 py-10">
      <div className="space-y-1">
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">{t("shop.title")}</h1>
        <p className="text-slate-500 dark:text-slate-400">
          {list.data ? t("shop.count", { count: list.data.pagination.total }) : t("shop.loading")}
        </p>
      </div>

      <SearchBar value={search} onChange={(v) => update({ search: v })} />
      <CategoryFilter categories={cats.data ?? []} activeId={categoryId} onChange={(id) => update({ categoryId: id })} />

      <Alert>{list.error}</Alert>

      {!list.loading && products.length === 0 && !list.error ? (
        <EmptyState icon="search" title={t("shop.empty_title")} text={t("shop.empty_text")} />
      ) : (
        <ProductGrid products={products} loading={list.loading} dimmed={list.loading && products.length > 0} skeletons={12} />
      )}

      {list.data && (
        <Pagination
          page={list.data.pagination.page}
          pages={list.data.pagination.totalPages}
          onPage={(n) => { update({ page: String(n) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        />
      )}
    </Container>
  );
}