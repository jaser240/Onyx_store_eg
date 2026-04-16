import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { getAllLocalProducts } from "@/lib/localProducts";
import { ProductCard } from "@/components/ProductCard";
import { Link, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Search, X, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState, useMemo } from "react";
import { useLanguage } from "@/hooks/useLanguage";

type SortKey = "default" | "priceAsc" | "priceDesc" | "newest" | "popular";
type PriceFilter = "all" | "under500" | "500to1000" | "over1000";

export default function Shop() {
  const { t } = useLanguage();
  const s = t.shop;
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const sectionFilter = (searchParams.get("section") as any) || "all";
  const categoryFilter = searchParams.get("category") || "";
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("default");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortOpen, setSortOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data: categories } = useListCategories();
  const { data: productsData, isLoading: apiLoading } = useListProducts({
    section: sectionFilter !== "all" ? sectionFilter : undefined,
    category: categoryFilter || undefined,
  });
  const localProductsFallback = useMemo(() => getAllLocalProducts(), []);
  const isLoading = apiLoading && !localProductsFallback.length;

  const filteredProducts = useMemo(() => {
    const apiProducts = productsData?.products;
    const base: any[] = apiProducts?.length ? apiProducts : localProductsFallback;

    let result = [...base];

    if (sectionFilter !== "all") {
      result = result.filter((p: any) => p.section === sectionFilter);
    }
    if (categoryFilter) {
      result = result.filter((p: any) => p.category === categoryFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((p: any) =>
        p.name.toLowerCase().includes(q) ||
        (p.description?.toLowerCase().includes(q)) ||
        (p.category || "").toLowerCase().includes(q)
      );
    }

    if (priceFilter === "under500") result = result.filter((p: any) => p.price < 500);
    else if (priceFilter === "500to1000") result = result.filter((p: any) => p.price >= 500 && p.price <= 1000);
    else if (priceFilter === "over1000") result = result.filter((p: any) => p.price > 1000);

    if (sortKey === "priceAsc") result.sort((a: any, b: any) => a.price - b.price);
    else if (sortKey === "priceDesc") result.sort((a: any, b: any) => b.price - a.price);
    else if (sortKey === "newest") result.sort((a: any, b: any) => b.id - a.id);
    else if (sortKey === "popular") result.sort((a: any, b: any) => {
      const scoreA = a.section === "best_sellers" ? 2 : a.section === "limited_edition" ? 1 : 0;
      const scoreB = b.section === "best_sellers" ? 2 : b.section === "limited_edition" ? 1 : 0;
      return scoreB - scoreA;
    });

    return result;
  }, [productsData?.products, searchQuery, sortKey, priceFilter, sectionFilter, categoryFilter]);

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

  const activeFiltersCount = [
    sectionFilter !== "all" ? 1 : 0,
    categoryFilter ? 1 : 0,
    priceFilter !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen bg-white text-black pt-20 md:pt-28 pb-16 md:pb-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-neutral-400 font-bold mb-1">Collection</p>
            <h1 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-black">
              {searchQuery ? `"${searchQuery}"` : s.title(sectionFilter)}
            </h1>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute start-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
            <input
              type="text"
              placeholder={s.search}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 border border-black/10 text-black placeholder-neutral-400 ps-10 pe-10 py-3 text-sm focus:outline-none focus:border-black/30 transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black transition-colors p-1">
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {searchQuery && (
          <p className="text-neutral-400 text-sm mb-5 font-medium">
            {s.results(filteredProducts.length, searchQuery)}
          </p>
        )}

        {/* Mobile: filter toggle bar */}
        <div className="flex items-center gap-3 mb-5 md:hidden">
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="flex items-center gap-2 border border-black/15 px-4 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-neutral-50 transition-colors"
          >
            <SlidersHorizontal size={13} />
            الفلتر
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 bg-black text-white text-[9px] font-black flex items-center justify-center rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Sort (mobile) */}
          <div className="relative flex-1">
            <button
              onClick={() => setSortOpen(v => !v)}
              className="flex items-center justify-between w-full gap-2 border border-black/15 text-neutral-500 text-xs uppercase tracking-widest px-4 py-2.5 transition-colors hover:bg-neutral-50 font-bold"
            >
              <span>{sortOptions.find(o => o.key === sortKey)?.label}</span>
              <ChevronDown size={12} className={`transition-transform shrink-0 ${sortOpen ? "rotate-180" : ""}`} />
            </button>
            {sortOpen && (
              <div className="absolute start-0 top-full mt-1 w-full bg-white border border-black/10 z-30 shadow-xl">
                {sortOptions.map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortKey(opt.key); setSortOpen(false); }}
                    className={`w-full text-start px-4 py-3 text-xs uppercase tracking-wider transition-colors hover:bg-neutral-50 ${sortKey === opt.key ? "text-black font-black" : "text-neutral-500"}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-neutral-400 text-xs whitespace-nowrap">{filteredProducts.length} منتج</p>
        </div>

        {/* Mobile filters panel */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden md:hidden mb-5"
            >
              <div className="border border-black/10 p-5 bg-gray-50 space-y-6">
                <FiltersContent
                  sectionFilter={sectionFilter}
                  categoryFilter={categoryFilter}
                  priceFilter={priceFilter}
                  setPriceFilter={setPriceFilter}
                  priceOptions={priceOptions}
                  categories={categories}
                  t={t}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-8 md:gap-12">
          {/* Desktop Sidebar */}
          <div className="hidden md:block w-52 shrink-0 space-y-8">
            <FiltersContent
              sectionFilter={sectionFilter}
              categoryFilter={categoryFilter}
              priceFilter={priceFilter}
              setPriceFilter={setPriceFilter}
              priceOptions={priceOptions}
              categories={categories}
              t={t}
            />
          </div>

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            {/* Desktop sort bar */}
            <div className="hidden md:flex items-center justify-between mb-6">
              <p className="text-neutral-400 text-xs uppercase tracking-wider font-medium">
                {filteredProducts.length} منتج
              </p>
              <div className="relative">
                <button
                  onClick={() => setSortOpen(v => !v)}
                  className="flex items-center gap-2 border border-black/12 text-neutral-500 hover:text-black text-xs uppercase tracking-wider px-4 py-2 transition-colors hover:border-black/25 font-bold"
                >
                  {s.sortBy}: <span className="text-black">{sortOptions.find(o => o.key === sortKey)?.label}</span>
                  <ChevronDown size={11} className={`transition-transform ${sortOpen ? "rotate-180" : ""}`} />
                </button>
                {sortOpen && (
                  <div className="absolute end-0 top-full mt-1 w-52 bg-white border border-black/10 z-30 shadow-xl">
                    {sortOptions.map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => { setSortKey(opt.key); setSortOpen(false); }}
                        className={`w-full text-start px-4 py-3 text-xs uppercase tracking-wider transition-colors hover:bg-neutral-50 ${sortKey === opt.key ? "text-black font-black" : "text-neutral-500"}`}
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
                <Loader2 className="animate-spin text-black w-8 h-8" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-20 text-neutral-400">
                <Search size={44} className="mx-auto mb-4 opacity-20" />
                <p className="text-lg font-black uppercase tracking-widest mb-2 text-black">{s.noResults}</p>
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="text-sm border-b border-neutral-300 pb-0.5 hover:text-black transition-colors mt-2 font-medium">
                    {s.clearSearch}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
                {filteredProducts.map((product: any, idx: number) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.3) }}
                  >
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

function FiltersContent({ sectionFilter, categoryFilter, priceFilter, setPriceFilter, priceOptions, categories, t }: any) {
  const s = t.shop;
  return (
    <>
      <div>
        <h3 className="font-black uppercase tracking-widest mb-4 text-xs text-black">{s.collections}</h3>
        <ul className="space-y-2.5">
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
        <h3 className="font-black uppercase tracking-widest mb-4 text-xs text-black">{s.categories}</h3>
        <ul className="space-y-2.5">
          <li><FilterLink label={s.allCategories} current={categoryFilter} value="" paramName="category" /></li>
          {categories?.categories.map((cat: any) => (
            <li key={cat.id}>
              <FilterLink label={cat.name} current={categoryFilter} value={cat.slug} paramName="category" />
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="font-black uppercase tracking-widest mb-4 text-xs text-black">{s.priceRange}</h3>
        <ul className="space-y-2.5">
          {priceOptions.map((opt: any) => (
            <li key={opt.key}>
              <button
                onClick={() => setPriceFilter(opt.key)}
                className={`text-sm uppercase tracking-wider transition-colors flex items-center gap-2 ${priceFilter === opt.key ? "text-black font-black" : "text-neutral-400 hover:text-black"}`}
              >
                {priceFilter === opt.key && <span className="w-1.5 h-1.5 bg-black inline-block flex-shrink-0" />}
                {opt.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function FilterLink({ label, current, value, paramName }: { label: string; current: string; value: string; paramName: string }) {
  const searchString = useSearch();
  const sp = new URLSearchParams(searchString);
  if (value) sp.set(paramName, value);
  else sp.delete(paramName);
  const isActive = current === value;
  return (
    <Link
      href={`/shop?${sp.toString()}`}
      className={`text-sm uppercase tracking-wider transition-colors flex items-center gap-2 ${isActive ? "text-black font-black" : "text-neutral-400 hover:text-black"}`}
    >
      {isActive && <span className="w-1.5 h-1.5 bg-black inline-block flex-shrink-0" />}
      {label}
    </Link>
  );
}
