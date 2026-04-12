import { Link } from "wouter";
import { Heart, ShoppingCart, Eye } from "lucide-react";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";
import { useState, useMemo } from "react";
import { QuickView } from "./QuickView";

const WHATSAPP_NUMBER = "201214540380";

function getStockInfo(productId: number) {
  const seed = productId * 17 + 3;
  const pct = 55 + (seed % 40);
  const left = 1 + (seed % 5);
  return { soldPct: pct, leftCount: left };
}

function getSmartBadge(product: Product, lang: "ar" | "en", badges: Record<string, string>): string | null {
  if (product.section === "best_sellers") return badges.bestSeller;
  if (product.section === "new_collection") return badges.newArrival;
  if (product.section === "limited_edition") return badges.limited;
  const seed = product.id * 13;
  if (seed % 5 === 0) return badges.premium;
  if (seed % 7 === 0) return badges.customerChoice;
  if (seed % 3 === 0) return badges.trending;
  return null;
}

export function ProductCard({ product }: { product: Product }) {
  const { addItem, openCart } = useCart();
  const { toggle, has } = useWishlist();
  const { t, lang } = useLanguage();
  const [justAdded, setJustAdded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const isWishlisted = has(product.id);

  const { soldPct, leftCount } = useMemo(() => getStockInfo(product.id), [product.id]);
  const badge = useMemo(() => getSmartBadge(product, lang, t.badges as Record<string, string>), [product, lang, t.badges]);

  const handleOrder = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const currentOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    localStorage.setItem("onyx_orders", (currentOrders + 1).toString());
    const message = encodeURIComponent(
      lang === "ar"
        ? `مرحبا، أريد طلب: ${product.name} - السعر: ${product.price.toLocaleString()} جنيه`
        : `Hello, I'd like to order: ${product.name} - Price: ${product.price.toLocaleString()} EGP`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, size: "M", color: "Black", quantity: 1 });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
    openCart();
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(product.id);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewOpen(true);
  };

  return (
    <>
      <Link href={`/product/${product.id}`} className="block">
        <div className="group relative flex flex-col bg-onyx-surface border border-onyx-border overflow-hidden cursor-pointer transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50">
          <div className="aspect-[3/4] overflow-hidden bg-zinc-900 relative">
            {/* Badges */}
            <div className="absolute top-3 start-3 z-10 flex flex-col gap-1.5">
              {product.section === "limited_edition" && product.limitedEditionExpiry && (
                <span className="bg-onyx-text text-onyx-bg text-[10px] font-black px-2 py-0.5 uppercase tracking-widest">
                  {t.product.limitedBadge}
                </span>
              )}
              {badge && product.section !== "limited_edition" && (
                <span className="bg-white/10 backdrop-blur-sm border border-white/20 text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-widest">
                  {badge}
                </span>
              )}
            </div>

            {!product.inStock && (
              <div className="absolute top-3 end-3 z-10 bg-red-900/90 text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-widest">
                {t.product.soldOut}
              </div>
            )}

            {/* Wishlist always visible on hover */}
            <button
              onClick={handleWishlist}
              className="absolute top-3 end-3 z-20 w-8 h-8 bg-black/60 backdrop-blur-sm flex items-center justify-center border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:border-white/40"
            >
              <Heart size={14} className={isWishlisted ? "fill-red-500 text-red-500" : "text-white"} />
            </button>

            {/* Quick view btn */}
            <button
              onClick={handleQuickView}
              className="absolute bottom-16 start-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-white/10 backdrop-blur-sm border border-white/20 text-white text-[10px] font-bold px-3 py-1.5 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center gap-1.5 hover:bg-white/20"
            >
              <Eye size={11} />
              {t.product.quickView}
            </button>

            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1580087256394-dc596e1c8f4f?w=400&q=80";
              }}
            />

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end gap-2 p-4">
              <button
                onClick={handleOrder}
                disabled={!product.inStock}
                className="w-full bg-white text-black font-black py-3 uppercase tracking-widest text-xs hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {t.product.orderNow.split(" ").slice(0, 2).join(" ")}
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`w-full border font-bold py-2 uppercase tracking-widest text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1 ${justAdded ? "border-green-400 text-green-400" : "border-white/60 text-white hover:border-white"}`}
              >
                <ShoppingCart size={12} />
                {justAdded ? t.product.added : t.cart.title}
              </button>
            </div>
          </div>

          {/* Info + Stock */}
          <div className="p-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-onyx-text truncate">{product.name}</h3>
            <div className="flex items-center justify-between mt-1">
              <p className="text-onyx-muted text-sm">{product.price.toLocaleString()} EGP</p>
              {product.inStock && leftCount <= 3 && (
                <span className="text-red-400 text-[10px] font-bold uppercase tracking-wide animate-pulse">
                  {t.product.lowStock(leftCount)}
                </span>
              )}
            </div>
            {product.inStock && (
              <div className="mt-2.5">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-onyx-muted uppercase tracking-wider">{t.product.soldPercent(soldPct)}</span>
                </div>
                <div className="h-1 bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-zinc-500 to-white transition-all"
                    style={{ width: `${soldPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Link>

      <QuickView product={quickViewOpen ? product : null} onClose={() => setQuickViewOpen(false)} />
    </>
  );
}
