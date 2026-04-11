import { useGetProduct } from "@workspace/api-client-react";
import { getGetProductQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingCart, Heart } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";

const WHATSAPP_NUMBER = "201214540380";
const SIZES = ["S", "M", "L", "XL"];
const COLORS = ["Black", "Charcoal", "White", "Gray"];

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = parseInt(params.id, 10);

  const { data: product, isLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });

  const { addItem, openCart } = useCart();
  const { toggle, has } = useWishlist();

  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedColor, setSelectedColor] = useState("Black");
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-onyx-bg flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-onyx-bg flex flex-col items-center justify-center gap-4">
        <p className="text-onyx-text text-2xl font-black uppercase tracking-widest">Product Not Found</p>
        <button onClick={() => navigate("/shop")} className="text-onyx-muted border-b border-onyx-border pb-1 text-sm uppercase tracking-wider hover:text-onyx-text transition-colors">
          Back to Shop
        </button>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      size: selectedSize,
      color: selectedColor,
      quantity,
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
    openCart();
  };

  const handleOrderNow = () => {
    const message = encodeURIComponent(
      `مرحبا، أريد طلب:\n• ${product.name}\n• المقاس: ${selectedSize}\n• اللون: ${selectedColor}\n• الكمية: ${quantity}\n• السعر: ${(product.price * quantity).toLocaleString()} جنيه`
    );
    const currentOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    localStorage.setItem("onyx_orders", (currentOrders + 1).toString());
    window.dispatchEvent(new Event("onyx_order_placed"));
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
  };

  const isWishlisted = has(product.id);

  return (
    <div className="min-h-screen bg-onyx-bg text-onyx-text pt-24 pb-24">
      <div className="max-w-6xl mx-auto px-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/shop")}
          className="flex items-center gap-2 text-onyx-muted hover:text-onyx-text transition-colors mb-8 text-sm uppercase tracking-wider group"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          {/* Image */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="aspect-[3/4] overflow-hidden bg-zinc-900">
              {product.section === "limited_edition" && (
                <div className="absolute top-4 left-4 z-10 bg-onyx-text text-onyx-bg text-xs font-bold px-3 py-1 uppercase tracking-widest">
                  Limited Edition
                </div>
              )}
              {!product.inStock && (
                <div className="absolute inset-0 z-10 bg-black/60 flex items-center justify-center">
                  <span className="text-white font-black uppercase tracking-widest text-xl">Out of Stock</span>
                </div>
              )}
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <button
              onClick={() => toggle(product.id)}
              className="absolute top-4 right-4 w-10 h-10 bg-onyx-bg/80 backdrop-blur-sm flex items-center justify-center border border-onyx-border hover:border-onyx-text/50 transition-colors"
            >
              <Heart
                size={18}
                className={isWishlisted ? "fill-red-500 text-red-500" : "text-onyx-muted"}
              />
            </button>
          </motion.div>

          {/* Details */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex flex-col justify-center"
          >
            <p className="text-onyx-muted text-xs uppercase tracking-widest mb-3">{product.category}</p>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-wider text-onyx-text mb-4">
              {product.name}
            </h1>
            {product.description && (
              <p className="text-onyx-muted text-sm leading-relaxed mb-6">{product.description}</p>
            )}
            <p className="text-3xl font-black text-onyx-text mb-8">
              {product.price.toLocaleString()} <span className="text-sm font-normal text-onyx-muted">EGP</span>
            </p>

            {/* Size */}
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-onyx-muted mb-3">
                المقاس: <span className="text-onyx-text font-bold">{selectedSize}</span>
              </p>
              <div className="flex gap-2">
                {SIZES.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`w-12 h-12 border font-bold text-sm uppercase tracking-wide transition-all ${
                      selectedSize === size
                        ? "border-onyx-text bg-onyx-text text-onyx-bg"
                        : "border-onyx-border text-onyx-muted hover:border-onyx-text/50 hover:text-onyx-text"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color */}
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-onyx-muted mb-3">
                اللون: <span className="text-onyx-text font-bold">{selectedColor}</span>
              </p>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`px-4 h-10 border font-bold text-xs uppercase tracking-wide transition-all ${
                      selectedColor === color
                        ? "border-onyx-text bg-onyx-text text-onyx-bg"
                        : "border-onyx-border text-onyx-muted hover:border-onyx-text/50 hover:text-onyx-text"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="mb-8">
              <p className="text-xs uppercase tracking-widest text-onyx-muted mb-3">الكمية</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-10 h-10 border border-onyx-border text-onyx-text hover:bg-onyx-hover transition-colors font-bold"
                >
                  −
                </button>
                <span className="text-xl font-black text-onyx-text w-8 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => q + 1)}
                  className="w-10 h-10 border border-onyx-border text-onyx-text hover:bg-onyx-hover transition-colors font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="flex justify-between items-center border-t border-onyx-border pt-4 mb-8">
              <span className="text-onyx-muted text-sm uppercase tracking-wider">الإجمالي</span>
              <span className="text-2xl font-black text-onyx-text">{(product.price * quantity).toLocaleString()} EGP</span>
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
                اطلب الآن عبر واتساب
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`w-full py-4 border font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                  addedToCart
                    ? "border-green-500 text-green-500 bg-green-500/10"
                    : "border-onyx-border text-onyx-text hover:bg-onyx-hover"
                }`}
              >
                <ShoppingCart size={18} />
                {addedToCart ? "✓ تمت الإضافة" : "أضف للسلة"}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
