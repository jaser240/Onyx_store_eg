import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingCart, Heart } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";

const WHATSAPP_NUMBER = "201214540380";
const SIZES = ["S", "M", "L", "XL"];
const COLORS = ["Black", "Charcoal", "White", "Gray"];

interface QuickViewProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickView({ product, onClose }: QuickViewProps) {
  const [, navigate] = useLocation();
  const { addItem, openCart } = useCart();
  const { toggle, has } = useWishlist();
  const { t, lang } = useLanguage();
  const p = t.product;

  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedColor, setSelectedColor] = useState("Black");
  const [justAdded, setJustAdded] = useState(false);

  const isWishlisted = product ? has(product.id) : false;

  const handleAddToCart = () => {
    if (!product) return;
    addItem({ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, size: selectedSize, color: selectedColor, quantity: 1 });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
    openCart();
    onClose();
  };

  const handleOrderNow = () => {
    if (!product) return;
    const message = encodeURIComponent(
      lang === "ar"
        ? `مرحبا، أريد طلب:\n• ${product.name}\n• المقاس: ${selectedSize}\n• اللون: ${selectedColor}\n• السعر: ${product.price.toLocaleString()} جنيه`
        : `Hello, I'd like to order:\n• ${product.name}\n• Size: ${selectedSize}\n• Color: ${selectedColor}\n• Price: ${product.price.toLocaleString()} EGP`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    onClose();
  };

  const handleViewDetails = () => {
    if (!product) return;
    navigate(`/product/${product.id}`);
    onClose();
  };

  return (
    <AnimatePresence>
      {product && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[80]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          >
            <div className="bg-zinc-950 border border-zinc-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2">
                {/* Image */}
                <div className="relative aspect-[3/4] sm:aspect-auto bg-zinc-900">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover object-center"
                    style={{ minHeight: "280px" }}
                  />
                  <button
                    onClick={() => toggle(product.id)}
                    className="absolute top-4 end-4 w-9 h-9 bg-black/60 backdrop-blur-sm flex items-center justify-center border border-white/10 hover:border-white/30 transition-colors"
                  >
                    <Heart size={16} className={isWishlisted ? "fill-red-500 text-red-500" : "text-white"} />
                  </button>
                  {product.section === "limited_edition" && (
                    <div className="absolute top-4 start-4 bg-white text-black text-[10px] font-black px-2 py-1 uppercase tracking-widest">
                      {p.limitedBadge}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-6 flex flex-col">
                  <div className="flex items-start justify-between mb-1">
                    <p className="text-zinc-500 text-[10px] uppercase tracking-widest">{product.category}</p>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors -mt-1">
                      <X size={18} />
                    </button>
                  </div>

                  <h2 className="text-xl font-black uppercase tracking-wider text-white mb-2">{product.name}</h2>
                  {product.description && (
                    <p className="text-zinc-500 text-xs leading-relaxed mb-4 line-clamp-3">{product.description}</p>
                  )}

                  <p className="text-2xl font-black text-white mb-5">
                    {product.price.toLocaleString()} <span className="text-sm font-normal text-zinc-500">EGP</span>
                  </p>

                  {/* Size */}
                  <div className="mb-4">
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">
                      {p.size}: <span className="text-white font-bold">{selectedSize}</span>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {SIZES.map(s => (
                        <button
                          key={s}
                          onClick={() => setSelectedSize(s)}
                          className={`w-10 h-10 border text-xs font-bold uppercase tracking-wide transition-all ${selectedSize === s ? "border-white bg-white text-black" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color */}
                  <div className="mb-6">
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">
                      {p.color}: <span className="text-white font-bold">{selectedColor}</span>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => setSelectedColor(c)}
                          className={`px-3 h-8 border text-[10px] font-bold uppercase tracking-wide transition-all ${selectedColor === c ? "border-white bg-white text-black" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto space-y-2">
                    <button
                      onClick={handleOrderNow}
                      disabled={!product.inStock}
                      className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      {p.orderNow}
                    </button>
                    <button
                      onClick={handleAddToCart}
                      disabled={!product.inStock}
                      className={`w-full py-3 border font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${justAdded ? "border-green-500 text-green-500" : "border-zinc-700 text-white hover:border-white"}`}
                    >
                      <ShoppingCart size={16} />
                      {justAdded ? p.added : p.addToCart}
                    </button>
                    <button
                      onClick={handleViewDetails}
                      className="w-full py-2 text-zinc-500 hover:text-white text-xs uppercase tracking-widest transition-colors"
                    >
                      {p.viewDetails} →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
