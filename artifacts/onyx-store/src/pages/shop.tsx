import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { Link, useSearch } from "wouter";
import { ListProductsSection } from "@workspace/api-client-react/src/generated/api.schemas";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export default function Shop() {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const sectionFilter = (searchParams.get("section") as ListProductsSection) || "all";
  const categoryFilter = searchParams.get("category") || "";

  const { data: categories } = useListCategories();
  const { data: productsData, isLoading } = useListProducts({
    section: sectionFilter !== "all" ? sectionFilter : undefined,
    category: categoryFilter || undefined,
  });

  return (
    <div className="min-h-screen bg-black text-white pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-black uppercase tracking-widest mb-12">
          {sectionFilter === "all" ? "All Products" : sectionFilter.replace("_", " ")}
        </h1>

        <div className="flex flex-col md:flex-row gap-12">
          {/* Sidebar Filters */}
          <div className="w-full md:w-64 shrink-0 space-y-12">
            <div>
              <h3 className="font-bold uppercase tracking-widest mb-6 text-gray-500">Collections</h3>
              <ul className="space-y-4">
                <li>
                  <FilterLink label="All" current={sectionFilter} value="all" paramName="section" />
                </li>
                <li>
                  <FilterLink label="New Collection" current={sectionFilter} value="new_collection" paramName="section" />
                </li>
                <li>
                  <FilterLink label="Best Sellers" current={sectionFilter} value="best_sellers" paramName="section" />
                </li>
                <li>
                  <FilterLink label="Limited Edition" current={sectionFilter} value="limited_edition" paramName="section" />
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold uppercase tracking-widest mb-6 text-gray-500">Categories</h3>
              <ul className="space-y-4">
                <li>
                  <FilterLink label="All Categories" current={categoryFilter} value="" paramName="category" />
                </li>
                {categories?.categories.map((cat) => (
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
                <Loader2 className="animate-spin text-white w-12 h-12" />
              </div>
            ) : productsData?.products.length === 0 ? (
              <div className="text-center py-24 text-gray-500">
                <p className="text-2xl font-bold uppercase tracking-widest mb-4">No products found</p>
                <p>The darkness holds nothing here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {productsData?.products.map((product, idx) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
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

function FilterLink({ label, current, value, paramName }: { label: string, current: string, value: string, paramName: string }) {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  
  if (value) {
    searchParams.set(paramName, value);
  } else {
    searchParams.delete(paramName);
  }
  
  const isActive = current === value;
  
  return (
    <Link 
      href={`/shop?${searchParams.toString()}`}
      className={`text-sm uppercase tracking-wider transition-colors ${isActive ? "text-white font-bold" : "text-gray-400 hover:text-gray-200"}`}
    >
      {isActive && <span className="mr-2">■</span>}
      {label}
    </Link>
  );
}
