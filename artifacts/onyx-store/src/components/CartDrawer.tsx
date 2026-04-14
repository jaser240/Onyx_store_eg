import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, ShoppingBag, Plus, Minus } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuth } from "@/hooks/useAuth";
import { OrderModal, OrderItem } from "@/components/OrderModal";

export function CartDrawer() {
  const { items, removeItem, updateQty, clearCart, total, count, isOpen, closeCart } = useCart();
  const { t } = useLanguage();
  const { requireAuth } = useAuth();
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<OrderItem | null>(null);

  const handleCheckout = () => {
    if (items.length === 0) return;

    const cartOrder: OrderItem = {
      name: "",
      size: "",
      color: "",
      quantity: 0,
      price: 0,
      isCart: true,
      cartItems: items.map(item => ({
        name: item.name,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        price: item.price,
      })),
    };

    requireAuth(() => {
      setPendingOrder(cartOrder);
      closeCart();
      setOrderModalOpen(true);
    });
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCart}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28 }}
              className="fixed top-0 right-0 h-full w-full sm:max-w-sm md:max-w-md bg-white border-l border-black/8 z-[70] flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 border-b border-black/8">
                <div className="flex items-center gap-3">
                  <ShoppingBag size={18} className="text-black" />
                  <h2 className="text-base font-black uppercase tracking-widest text-black">
                    {t.cart.title} ({count})
                  </h2>
                </div>
                <button onClick={closeCart} className="w-9 h-9 flex items-center justify-center text-neutral-400 hover:text-black transition-colors rounded-full hover:bg-neutral-100 active:bg-neutral-200">
                  <X size={20} />
                </button>
              </div>

              {/* Items */}
              <div className="flex-1 overflow-y-auto py-4 px-5 md:px-6 space-y-3">
                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-16">
                    <ShoppingBag size={44} className="text-neutral-200" />
                    <p className="text-neutral-400 uppercase tracking-widest text-sm font-medium">{t.cart.empty}</p>
                  </div>
                ) : (
                  items.map((item, i) => (
                    <motion.div
                      key={`${item.id}-${item.size}-${item.color}`}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex gap-3 border border-black/8 p-3"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-20 md:w-20 md:h-24 object-cover object-center flex-shrink-0 bg-gray-100"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold uppercase tracking-wider text-xs md:text-sm text-black truncate">{item.name}</h3>
                        <p className="text-xs text-neutral-400 mt-0.5 uppercase">{item.size} · {item.color}</p>
                        <p className="text-sm font-black text-black mt-1">{item.price.toLocaleString()} EGP</p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQty(item.id, item.size, item.color, item.quantity - 1)}
                            className="w-7 h-7 border border-black/15 flex items-center justify-center text-black hover:bg-neutral-100 active:bg-neutral-200 transition-colors"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="text-sm font-bold text-black w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.id, item.size, item.color, item.quantity + 1)}
                            className="w-7 h-7 border border-black/15 flex items-center justify-center text-black hover:bg-neutral-100 active:bg-neutral-200 transition-colors"
                          >
                            <Plus size={11} />
                          </button>
                          <button
                            onClick={() => removeItem(item.id, item.size, item.color)}
                            className="ms-auto text-neutral-300 hover:text-red-500 active:text-red-600 transition-colors p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Footer */}
              {items.length > 0 && (
                <div className="border-t border-black/8 px-5 py-5 md:px-6 space-y-3 bg-white">
                  <div className="flex justify-between items-center py-1">
                    <span className="uppercase tracking-widest text-xs text-neutral-500 font-medium">{t.cart.total}</span>
                    <span className="text-xl font-black text-black">{total.toLocaleString()} EGP</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="w-full bg-green-600 hover:bg-green-500 active:bg-green-700 text-white font-black uppercase tracking-widest py-4 transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    {t.cart.checkout}
                  </button>
                  <button
                    onClick={clearCart}
                    className="w-full border border-black/12 text-neutral-400 hover:text-black hover:border-black/25 font-bold uppercase tracking-widest py-2.5 text-xs transition-colors"
                  >
                    {t.cart.clear}
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <OrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        orderItem={pendingOrder}
      />
    </>
  );
}
