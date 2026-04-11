import { useListProducts } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { useWishlist } from "@/hooks/useWishlist";
import { motion } from "framer-motion";
import { Heart, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function Wishlist() {
  const { ids } = useWishlist();
  const { data: allProducts, isLoading } = useListProducts({});

  const wishlistProducts = allProducts?.products.filter(p => ids.includes(p.id)) ?? [];

  return (
    <div className="min-h-screen bg-onyx-bg text-onyx-text pt-28 pb-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-12">
          <Link href="/shop">
            <button className="text-onyx-muted hover:text-onyx-text transition-colors">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <div className="flex items-center gap-3">
            <Heart size={24} className="fill-red-500 text-red-500" />
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-widest">Wishlist</h1>
          </div>
          <span className="text-onyx-muted text-sm uppercase tracking-wider">({ids.length} items)</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="aspect-[3/4] bg-zinc-900 animate-pulse" />)}
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <Heart size={64} className="text-onyx-muted opacity-20" />
            <p className="text-onyx-muted text-xl font-bold uppercase tracking-widest">لا يوجد منتجات محفوظة</p>
            <Link href="/shop">
              <button className="border border-onyx-border text-onyx-text px-8 py-3 font-bold uppercase tracking-widest text-sm hover:bg-onyx-hover transition-colors">
                تصفح المتجر
              </button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {wishlistProducts.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
