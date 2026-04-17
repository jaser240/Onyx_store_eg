import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { Link } from "wouter";
import { useListProducts } from "@workspace/api-client-react";
import { getAllLocalProducts } from "@/lib/localProducts";
import { useMemo } from "react";

export function WishlistDrawer() {
  const { ids, toggle, isOpen, closeWishlist } = useWishlist();
  const { addItem, openCart } = useCart();

  const { data: apiData } = useListProducts({
    query: { retry: 0, staleTime: 30_000, enabled: isOpen },
  });

  const allProducts = useMemo(() => {
    if (apiData?.products?.length) return apiData.products;
    return getAllLocalProducts() as any[];
  }, [apiData?.products]);

  const wishlistProducts = useMemo(
    () => allProducts.filter(p => ids.includes(p.id)),
    [allProducts, ids]
  );

  const handleMoveToCart = (product: any) => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl || product.images?.[0] || "",
      size: product.sizes?.[0] || "M",
      color: product.colors?.[0] || "أسود",
      quantity: 1,
    });
    toggle(product.id);
    closeWishlist();
    openCart();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeWishlist}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60]"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28 }}
            className="fixed top-0 right-0 h-full w-full sm:max-w-sm md:max-w-md bg-white border-l border-black/8 z-[70] flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 border-b border-black/8">
              <div className="flex items-center gap-3">
                <Heart size={18} className="fill-red-500 text-red-500" />
                <h2 className="text-base font-black uppercase tracking-widest text-black">
                  المفضلة ({ids.length})
                </h2>
              </div>
              <button
                onClick={closeWishlist}
                className="w-9 h-9 flex items-center justify-center text-neutral-400 hover:text-black transition-colors rounded-full hover:bg-neutral-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 px-5 md:px-6 space-y-3">
              {wishlistProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-16">
                  <Heart size={44} className="text-neutral-200" />
                  <p className="text-neutral-400 uppercase tracking-widest text-sm font-medium">
                    لا توجد منتجات في المفضلة
                  </p>
                  <Link href="/shop" onClick={closeWishlist}>
                    <button className="bg-black text-white px-6 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-neutral-800 transition-colors">
                      تصفح المتجر
                    </button>
                  </Link>
                </div>
              ) : (
                wishlistProducts.map((product, i) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: i * 0.04 }}
                    className="flex gap-3 border border-black/8 p-3"
                  >
                    <Link href={`/product/${product.id}`} onClick={closeWishlist}>
                      <img
                        src={product.imageUrl || product.images?.[0] || ""}
                        alt={product.name}
                        className="w-16 h-20 md:w-20 md:h-24 object-cover object-center flex-shrink-0 bg-gray-100 cursor-pointer"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold uppercase tracking-wider text-xs md:text-sm text-black truncate">
                        {product.name}
                      </h3>
                      <p className="text-sm font-black text-black mt-1">
                        {product.price?.toLocaleString()} EGP
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => handleMoveToCart(product)}
                          className="flex-1 bg-black text-white text-[10px] font-black uppercase tracking-widest py-1.5 px-2 hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1"
                        >
                          <ShoppingBag size={11} />
                          أضف للسلة
                        </button>
                        <button
                          onClick={() => toggle(product.id)}
                          className="text-neutral-300 hover:text-red-500 transition-colors p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {wishlistProducts.length > 0 && (
              <div className="border-t border-black/8 px-5 py-4 md:px-6">
                <Link href="/wishlist" onClick={closeWishlist}>
                  <button className="w-full border border-black/15 text-black hover:bg-black hover:text-white font-black uppercase tracking-widest py-3 text-xs transition-colors flex items-center justify-center gap-2">
                    عرض كامل المفضلة
                    <ArrowRight size={14} />
                  </button>
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
