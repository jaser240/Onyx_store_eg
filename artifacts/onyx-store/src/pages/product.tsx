import { useGetProduct, useListProducts, getGetProductQueryKey } from "@workspace/api-client-react";
import { getLocalProduct, getAllLocalProducts, DEFAULT_SIZES, DEFAULT_COLORS } from "@/lib/localProducts";
import { useParams, useLocation } from "wouter";
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ShoppingCart, Heart, Ruler, ZoomIn, X, Shield, RefreshCw, Truck, Banknote } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { SizeGuide } from "@/components/SizeGuide";
import { ProductCard } from "@/components/ProductCard";
import { OrderModal, OrderItem } from "@/components/OrderModal";
import { getColorHex } from "@/lib/colorMap";

function getStockInfo(productId: number) {
  const nowBucket = Math.floor(Date.now() / 45000);
  const seed = productId * 17 + nowBucket;
  const pct = 58 + (seed % 36);
  const left = 1 + (seed % 4);
  const boughtToday = 8 + ((productId * 13 + nowBucket) % 19);
  return { soldPct: pct, leftCount: left, boughtToday };
}

function getViewers(productId: number) {
  const nowBucket = Math.floor(Date.now() / 30000);
  return 3 + ((productId * 7 + nowBucket) % 11);
}

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { t, lang } = useLanguage();
  const p = t.product;
  const id = parseInt(params.id, 10);

  const { data: apiProduct, isLoading: apiLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });

  const { data: allProducts } = useListProducts({});

  const product = useMemo(() => {
    if (apiProduct) return apiProduct;
    return getLocalProduct(id) as any ?? null;
  }, [apiProduct, id]);

  const isLoading = apiLoading && !product;

  const { addItem, openCart } = useCart();
  const { toggle, has } = useWishlist();
  const { addViewed } = useRecentlyViewed();

  const sizes: string[] = useMemo(() => (product as any)?.sizes?.length ? (product as any).sizes : DEFAULT_SIZES, [product]);
  const colors: string[] = useMemo(() => (product as any)?.colors?.length ? (product as any).colors : DEFAULT_COLORS, [product]);

  const [selectedSize, setSelectedSize] = useState(() => sizes[0] || "M");
  const [selectedColor, setSelectedColor] = useState(() => colors[0] || "Black");

  useEffect(() => {
    setSelectedSize(sizes[0] || "M");
    setSelectedColor(colors[0] || "Black");
  }, [product?.id]);
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<OrderItem | null>(null);
  const [scarcityTick, setScarcityTick] = useState(0);

  useEffect(() => {
    if (id) addViewed(id);
  }, [id, addViewed]);

  useEffect(() => {
    const interval = setInterval(() => setScarcityTick(tick => tick + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const { soldPct, leftCount, boughtToday } = useMemo(() => product ? getStockInfo(product.id) : { soldPct: 70, leftCount: 3, boughtToday: 15 }, [product, scarcityTick]);
  const viewers = useMemo(() => product ? getViewers(product.id) : 5, [product, scarcityTick]);

  const images = useMemo(() => product ? [product.imageUrl] : [], [product]);

  const related = useMemo(() => {
    if (!product) return [];
    const pool: any[] = allProducts?.products?.length
      ? allProducts.products
      : getAllLocalProducts();
    return pool
      .filter(pr => pr.id !== product.id && pr.inStock)
      .sort((a, b) => {
        const aScore = (a.category === product.category ? 3 : 0) + (a.section === product.section ? 2 : 0) + (Math.abs(a.price - product.price) < 350 ? 1 : 0);
        const bScore = (b.category === product.category ? 3 : 0) + (b.section === product.section ? 2 : 0) + (Math.abs(b.price - product.price) < 350 ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 4);
  }, [allProducts?.products, product]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-black/10 border-t-black rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4">
        <p className="text-black text-2xl font-black uppercase tracking-widest">{p.notFound}</p>
        <button onClick={() => navigate("/shop")} className="text-neutral-500 border-b border-black/20 pb-1 text-sm uppercase tracking-wider hover:text-black transition-colors">
          {p.backToShop}
        </button>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, size: selectedSize, color: selectedColor, quantity });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
    openCart();
  };

  const handleOrderNow = () => {
    const orderItem: OrderItem = {
      name: product.name,
      size: selectedSize,
      color: selectedColor,
      quantity,
      price: product.price,
      deposit: (product as any).deposit || 0,
    };
    setPendingOrder(orderItem);
    setOrderModalOpen(true);
  };

  const isWishlisted = has(product.id);

  return (
    <div className="min-h-screen bg-white text-black pt-20 md:pt-24 pb-28 md:pb-32">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <button
          onClick={() => navigate("/shop")}
          className="flex items-center gap-2 text-neutral-500 hover:text-black transition-colors mb-6 md:mb-8 text-xs uppercase tracking-widest group font-bold"
        >
          <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
          {p.back}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 lg:gap-20">
          {/* Image Gallery */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="relative">
            <div
              className="aspect-[3/4] overflow-hidden bg-gray-100 relative cursor-zoom-in group"
              onClick={() => setLightboxOpen(true)}
            >
              {product.section === "limited_edition" && (
                <div className="absolute top-4 start-4 z-10 bg-onyx-text text-onyx-bg text-xs font-bold px-3 py-1 uppercase tracking-widest">
                  {p.limitedEdition}
                </div>
              )}
              {!product.inStock && (
                <div className="absolute inset-0 z-10 bg-black/60 flex items-center justify-center">
                  <span className="text-white font-black uppercase tracking-widest text-xl">{p.outOfStock}</span>
                </div>
              )}
              <img src={images[imgIdx] || product.imageUrl} alt={product.name} className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="bg-black/40 backdrop-blur-sm px-4 py-2 flex items-center gap-2 text-white text-xs uppercase tracking-widest">
                  <ZoomIn size={14} />
                  Zoom
                </div>
              </div>
            </div>

            {/* Wishlist */}
            <button
              onClick={() => toggle(product.id)}
              className="absolute top-4 end-4 w-10 h-10 bg-white/90 backdrop-blur-sm flex items-center justify-center border border-black/10 hover:border-black/30 transition-colors z-10"
            >
              <Heart size={18} className={isWishlisted ? "fill-black text-black" : "text-neutral-500"} />
            </button>

            {/* Viewers FOMO */}
            {product.inStock && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-onyx-muted">
                <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 px-3 py-1.5 rounded-full">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  {p.viewers(viewers)}
                </span>
                <span className="inline-flex items-center gap-2 bg-red-50 text-red-600 px-3 py-1.5 rounded-full font-bold">
                  {p.lowStock(leftCount)}
                </span>
                <span className="inline-flex items-center gap-2 bg-black text-white px-3 py-1.5 rounded-full font-bold">
                  تم شراء {boughtToday} قطعة اليوم
                </span>
              </div>
            )}
          </motion.div>

          {/* Details */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex flex-col justify-center">
            <p className="text-onyx-muted text-xs uppercase tracking-widest mb-3">{product.category}</p>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-wider text-onyx-text mb-4">{product.name}</h1>
            {product.description && <p className="text-onyx-muted text-sm leading-relaxed mb-6">{product.description}</p>}
            <p className="text-3xl font-black text-onyx-text mb-2">
              {product.price.toLocaleString()} <span className="text-sm font-normal text-onyx-muted">EGP</span>
            </p>

            {(product as any).deposit > 0 && (
              <div className="inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded-lg mb-4 text-sm font-bold">
                <Banknote size={15} />
                العربون المطلوب: {(product as any).deposit.toLocaleString()} جنيه
              </div>
            )}

            {/* Stock indicator */}
            {product.inStock && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs text-onyx-muted uppercase tracking-wider">{p.soldPercent(soldPct)}</span>
                  {leftCount <= 3 && (
                    <span className="text-red-400 text-xs font-bold animate-pulse">{p.lowStock(leftCount)}</span>
                  )}
                </div>
                <div className="h-1.5 bg-gray-100 overflow-hidden">
                  <div className="h-full bg-black" style={{ width: `${soldPct}%` }} />
                </div>
              </div>
            )}

            {/* Size */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs uppercase tracking-widest text-onyx-muted">
                  {p.size}: <span className="text-onyx-text font-bold">{selectedSize}</span>
                </p>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="flex items-center gap-1 text-xs text-onyx-muted hover:text-onyx-text transition-colors underline underline-offset-2"
                >
                  <Ruler size={12} />
                  {p.noSizeGuide}
                </button>
              </div>
              <div className="flex gap-2 flex-wrap">
                {sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`h-11 min-w-[44px] px-2 border font-bold text-sm uppercase tracking-wide transition-all duration-200 ${selectedSize === size ? "border-onyx-text bg-onyx-text text-onyx-bg scale-105" : "border-onyx-border text-onyx-muted hover:border-onyx-text/50 hover:text-onyx-text"}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color */}
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-onyx-muted mb-3">
                {p.color}: <span className="text-onyx-text font-bold">{selectedColor}</span>
              </p>
              <div className="flex gap-3 flex-wrap items-center">
                {colors.map(color => {
                  const hex = getColorHex(color);
                  const isSelected = selectedColor === color;
                  const isLight = hex === "#ffffff" || hex === "#f5f0e8" || hex === "#e5e7eb" || hex === "#d4b896";
                  return (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      title={color}
                      className={`w-9 h-9 rounded-full transition-all duration-200 ${
                        isSelected ? "ring-2 ring-offset-2 ring-black scale-110" : "hover:scale-105"
                      } ${isLight ? "border border-black/20" : ""}`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Quantity */}
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-onyx-muted mb-3">{p.quantity}</p>
              <div className="flex items-center gap-3">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 border border-onyx-border text-onyx-text hover:bg-onyx-hover transition-colors font-bold">−</button>
                <span className="text-xl font-black text-onyx-text w-8 text-center">{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)} className="w-10 h-10 border border-onyx-border text-onyx-text hover:bg-onyx-hover transition-colors font-bold">+</button>
              </div>
            </div>

            {/* Total */}
            <div className="flex justify-between items-center border-t border-onyx-border pt-4 mb-6">
              <span className="text-onyx-muted text-sm uppercase tracking-wider">{p.total}</span>
              <span className="text-2xl font-black text-onyx-text">{(product.price * quantity).toLocaleString()} EGP</span>
            </div>

            {/* Guarantees */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {[
                { icon: <Shield size={14} />, text: p.guarantee },
                { icon: <RefreshCw size={14} />, text: p.freeReturn },
                { icon: <Truck size={14} />, text: p.fastDelivery },
              ].map(({ icon, text }) => (
                <div key={text} className="border border-onyx-border p-2.5 text-center">
                  <div className="flex justify-center mb-1 text-onyx-muted">{icon}</div>
                  <p className="text-[10px] uppercase tracking-wider text-onyx-muted leading-tight">{text}</p>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleOrderNow}
                disabled={!product.inStock}
                className="w-full py-4 bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {p.orderNow}
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`w-full py-4 border font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${addedToCart ? "border-green-500 text-green-500 bg-green-500/10" : "border-onyx-border text-onyx-text hover:bg-onyx-hover"}`}
              >
                <ShoppingCart size={18} />
                {addedToCart ? p.added : p.addToCart}
              </button>
            </div>
          </motion.div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-24">
            <h2 className="text-2xl font-black uppercase tracking-widest mb-8">{p.relatedProducts}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((rp, idx) => (
                <motion.div key={rp.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.08 }}>
                  <ProductCard product={rp} />
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky CTA on mobile */}
      {product.inStock && (
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/96 backdrop-blur-sm border-t border-black/8 p-4 flex gap-3 shadow-lg">
          <button
            onClick={handleAddToCart}
            className={`flex-1 py-3.5 border-2 font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-1 ${addedToCart ? "border-green-500 text-green-600" : "border-black text-black"}`}
          >
            <ShoppingCart size={16} />
            {addedToCart ? p.added : p.addToCart}
          </button>
          <button
            onClick={handleOrderNow}
            className="flex-1 py-3.5 bg-green-600 hover:bg-green-500 active:bg-green-700 text-white font-black uppercase tracking-widest text-sm transition-colors"
          >
            {lang === "ar" ? "اطلب الآن" : "Order Now"}
          </button>
        </div>
      )}

      <SizeGuide open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxOpen(false)}
              className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center"
            >
              <button className="absolute top-4 end-4 text-white/60 hover:text-white transition-colors z-10">
                <X size={28} />
              </button>
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                src={images[imgIdx] || product.imageUrl}
                alt={product.name}
                className="max-h-[90vh] max-w-[90vw] object-contain"
                onClick={e => e.stopPropagation()}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <OrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        orderItem={pendingOrder}
      />
    </div>
  );
}
