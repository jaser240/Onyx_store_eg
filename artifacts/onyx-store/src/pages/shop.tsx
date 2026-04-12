import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { Link, useSearch } from "wouter";
import { ListProductsSection } from "@workspace/api-client-react/src/generated/api.schemas";
import { motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import { useState, useMemo } from "react";
import { useLanguage } from "@/hooks/useLanguage";

export default function Shop() {
  const { t } = useLanguage();
  const s = t.shop;
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const sectionFilter = (searchParams.get("section") as ListProductsSection) || "all";
  const categoryFilter = searchParams.get("category") || "";
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories } = useListCategories();
  const { data: productsData, isLoading } = useListProducts({
    section: sectionFilter !== "all" ? sectionFilter : undefined,
    category: categoryFilter || undefined,
  });

  const filteredProducts = useMemo(() => {
    if (!productsData?.products) return [];
    if (!searchQuery.trim()) return productsData.products;
    const q = searchQuery.toLowerCase().trim();
    return productsData.products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.description?.toLowerCase().includes(q)) ||
      p.category.toLowerCase().includes(q)
    );
  }, [productsData?.products, searchQuery]);

  return (
    <div className="min-h-screen bg-onyx-bg text-onyx-text pt-28 pb-24 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header + Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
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
          <div className="w-full md:w-56 shrink-0 space-y-10">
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
          </div>

          {/* Product Grid */}
          <div className="flex-1">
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
