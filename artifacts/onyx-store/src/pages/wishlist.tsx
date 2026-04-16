import { useListProducts } from "@workspace/api-client-react";
import { getAllLocalProducts } from "@/lib/localProducts";
import { ProductCard } from "@/components/ProductCard";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ArrowLeft, ShoppingBag } from "lucide-react";
import { Link } from "wouter";
import { useMemo } from "react";

export default function Wishlist() {
  const { ids, toggle } = useWishlist();
  const { t } = useLanguage();
  const wl = t.wishlist;

  const { data: apiData } = useListProducts({
    query: { retry: 0, staleTime: 30_000 },
  });

  const allProducts = useMemo(() => {
    if (apiData?.products?.length) return apiData.products;
    return getAllLocalProducts() as any[];
  }, [apiData?.products]);

  const wishlistProducts = useMemo(
    () => allProducts.filter(p => ids.includes(p.id)),
    [allProducts, ids]
  );

  return (
    <div className="min-h-screen bg-white text-black pt-24 pb-24 px-4 md:px-6" dir="rtl">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-4 mb-10 flex-wrap">
          <Link href="/shop">
            <button className="w-9 h-9 flex items-center justify-center border border-black/10 hover:border-black transition-colors">
              <ArrowLeft size={16} />
            </button>
          </Link>
          <div className="flex items-center gap-3">
            <Heart size={22} className="fill-red-500 text-red-500" />
            <h1 className="text-3xl md:text-4xl font-black uppercase tracking-widest">{wl.title}</h1>
          </div>
          {ids.length > 0 && (
            <span className="text-neutral-400 text-sm font-bold uppercase tracking-widest">
              {wl.items(ids.length)}
            </span>
          )}
        </div>

        {/* Empty State */}
        {wishlistProducts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center py-28 gap-6"
          >
            <div className="relative w-24 h-24 flex items-center justify-center">
              <Heart size={80} className="text-black/6" />
              <Heart size={38} className="text-red-300 absolute" />
            </div>
            <div className="text-center">
              <p className="text-black text-xl font-black uppercase tracking-widest mb-2">{wl.empty}</p>
              <p className="text-neutral-400 text-sm">أضف المنتجات بالضغط على ❤️</p>
            </div>
            <Link href="/shop">
              <button className="bg-black text-white px-10 py-3.5 font-black uppercase tracking-widest text-sm hover:bg-neutral-800 active:bg-neutral-900 transition-colors flex items-center gap-2">
                <ShoppingBag size={16} />
                {wl.browse}
              </button>
            </Link>
          </motion.div>
        )}

        {/* Products Grid */}
        {wishlistProducts.length > 0 && (
          <>
            <AnimatePresence mode="popLayout">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {wishlistProducts.map((product, idx) => (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, scale: 0.93 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.28, delay: idx * 0.06 }}
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>

            {wishlistProducts.length > 1 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-10 flex justify-center"
              >
                <button
                  onClick={() => wishlistProducts.forEach(p => toggle(p.id))}
                  className="border border-red-200 text-red-500 hover:bg-red-50 hover:border-red-400 px-6 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  مسح الكل
                </button>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
