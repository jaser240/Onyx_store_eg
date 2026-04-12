import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { Link, useSearch } from "wouter";
import { ListProductsSection } from "@workspace/api-client-react/src/generated/api.schemas";
import { motion } from "framer-motion";
import { Loader2, Search, X, ChevronDown } from "lucide-react";
import { useState, useMemo } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";

type SortKey = "default" | "priceAsc" | "priceDesc" | "newest" | "popular";
type PriceFilter = "all" | "under500" | "500to1000" | "over1000";

export default function Shop() {
  const { t } = useLanguage();
  const s = t.shop;
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const sectionFilter = (searchParams.get("section") as ListProductsSection) || "all";
  const categoryFilter = searchParams.get("category") || "";
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("default");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortOpen, setSortOpen] = useState(false);

  const { data: categories } = useListCategories();
  const { data: productsData, isLoading } = useListProducts({
    section: sectionFilter !== "all" ? sectionFilter : undefined,
    category: categoryFilter || undefined,
  });

  const filteredProducts = useMemo(() => {
    if (!productsData?.products) return [];
    let result = [...productsData.products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.description?.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
      );
    }

    if (priceFilter === "under500") result = result.filter(p => p.price < 500);
    else if (priceFilter === "500to1000") result = result.filter(p => p.price >= 500 && p.price <= 1000);
    else if (priceFilter === "over1000") result = result.filter(p => p.price > 1000);

    if (sortKey === "priceAsc") result.sort((a, b) => a.price - b.price);
    else if (sortKey === "priceDesc") result.sort((a, b) => b.price - a.price);
    else if (sortKey === "newest") result.sort((a, b) => b.id - a.id);
    else if (sortKey === "popular") result.sort((a, b) => {
      const scoreA = a.section === "best_sellers" ? 2 : a.section === "limited_edition" ? 1 : 0;
      const scoreB = b.section === "best_sellers" ? 2 : b.section === "limited_edition" ? 1 : 0;
      return scoreB - scoreA;
    });

    return result;
  }, [productsData?.products, searchQuery, sortKey, priceFilter]);

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: "default", label: s.sortOptions.default },
    { key: "priceAsc", label: s.sortOptions.priceAsc },
    { key: "priceDesc", label: s.sortOptions.priceDesc },
    { key: "newest", label: s.sortOptions.newest },
    { key: "popular", label: s.sortOptions.popular },
  ];

  const priceOptions: { key: PriceFilter; label: string }[] = [
    { key: "all", label: s.allCategories },
    { key: "under500", label: s.priceUnder(500) },
    { key: "500to1000", label: "500 – 1,000 EGP" },
    { key: "over1000", label: s.priceOver(1000) },
  ];

  return (
    <div className="min-h-screen bg-onyx-bg text-onyx-text pt-28 pb-24 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header + Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-widest">
            {searchQuery ? `"${searchQuery}"` : s.title(sectionFilter)}
          </h1>
          <div className="relative w-full md:w-80">
            <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-onyx-muted pointer-events-none" />
            <input
              type="text"
              placeholder={s.search}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-onyx-surface border border-onyx-border text-onyx-text placeholder-onyx-muted ps-10 pe-10 py-3 text-sm focus:outline-none focus:border-onyx-text/50 transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute end-3 top-1/2 -translate-y-1/2 text-onyx-muted hover:text-onyx-text transition-colors">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {searchQuery && (
          <p className="text-onyx-muted text-sm mb-6 uppercase tracking-wider">
            {s.results(filteredProducts.length, searchQuery)}
          </p>
        )}

        <div className="flex flex-col md:flex-row gap-10">
          {/* Sidebar */}
          <div className="w-full md:w-56 shrink-0 space-y-8">
            <div>
              <h3 className="font-bold uppercase tracking-widest mb-5 text-xs text-onyx-muted">{s.collections}</h3>
              <ul className="space-y-3">
                {[
                  { value: "all", label: s.all },
                  { value: "new_collection", label: t.home.newCollection },
                  { value: "best_sellers", label: t.home.bestSellers },
                  { value: "limited_edition", label: t.home.limitedEdition },
                ].map(opt => (
                  <li key={opt.value}>
                    <FilterLink label={opt.label} current={sectionFilter} value={opt.value} paramName="section" />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-bold uppercase tracking-widest mb-5 text-xs text-onyx-muted">{s.categories}</h3>
              <ul className="space-y-3">
                <li><FilterLink label={s.allCategories} current={categoryFilter} value="" paramName="category" /></li>
                {categories?.categories.map(cat => (
                  <li key={cat.id}>
                    <FilterLink label={cat.name} current={categoryFilter} value={cat.slug} paramName="category" />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-bold uppercase tracking-widest mb-5 text-xs text-onyx-muted">{s.priceRange}</h3>
              <ul className="space-y-3">
                {priceOptions.map(opt => (
                  <li key={opt.key}>
                    <button
                      onClick={() => setPriceFilter(opt.key)}
                      className={`text-sm uppercase tracking-wider transition-colors flex items-center gap-2 ${priceFilter === opt.key ? "text-onyx-text font-bold" : "text-onyx-muted hover:text-onyx-text"}`}
                    >
                      {priceFilter === opt.key && <span className="w-1.5 h-1.5 bg-onyx-text inline-block flex-shrink-0" />}
                      {opt.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1">
            {/* Sort bar */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-onyx-muted text-xs uppercase tracking-wider">
                {filteredProducts.length} {t.product.notFound.includes("Not") ? "products" : "منتج"}
              </p>
              <div className="relative">
                <button
                  onClick={() => setSortOpen(v => !v)}
                  className="flex items-center gap-2 border border-onyx-border text-onyx-muted hover:text-onyx-text text-xs uppercase tracking-wider px-4 py-2 transition-colors"
                >
                  {s.sortBy}: <span className="text-onyx-text font-bold">{sortOptions.find(o => o.key === sortKey)?.label}</span>
                  <ChevronDown size={12} className={`transition-transform ${sortOpen ? "rotate-180" : ""}`} />
                </button>
                {sortOpen && (
                  <div className="absolute end-0 top-full mt-1 w-52 bg-onyx-surface border border-onyx-border z-30 shadow-2xl">
                    {sortOptions.map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => { setSortKey(opt.key); setSortOpen(false); }}
                        className={`w-full text-start px-4 py-3 text-xs uppercase tracking-wider transition-colors hover:bg-onyx-hover ${sortKey === opt.key ? "text-onyx-text font-black" : "text-onyx-muted"}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="animate-spin text-onyx-text w-10 h-10" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-24 text-onyx-muted">
                <Search size={48} className="mx-auto mb-4 opacity-20" />
                <p className="text-xl font-black uppercase tracking-widest mb-2">{s.noResults}</p>
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="text-sm border-b border-onyx-border pb-0.5 hover:text-onyx-text transition-colors mt-2">
                    {s.clearSearch}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product, idx) => (
                  <motion.div key={product.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: idx * 0.04 }}>
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterLink({ label, current, value, paramName }: { label: string; current: string; value: string; paramName: string }) {
  const searchString = useSearch();
  const sp = new URLSearchParams(searchString);
  if (value) sp.set(paramName, value);
  else sp.delete(paramName);
  const isActive = current === value;
  return (
    <Link href={`/shop?${sp.toString()}`} className={`text-sm uppercase tracking-wider transition-colors flex items-center gap-2 ${isActive ? "text-onyx-text font-bold" : "text-onyx-muted hover:text-onyx-text"}`}>
      {isActive && <span className="w-1.5 h-1.5 bg-onyx-text inline-block flex-shrink-0" />}
      {label}
    </Link>
  );
}
