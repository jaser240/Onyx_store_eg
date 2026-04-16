import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MapPin, ChevronDown, CheckCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { saveOrder } from "@/lib/orders";

const WHATSAPP_NUMBER = "201214540380";

const EGYPT_GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحر الأحمر",
  "البحيرة", "الفيوم", "الغربية", "الإسماعيلية", "المنوفية",
  "المنيا", "القليوبية", "الوادي الجديد", "السويس", "أسوان",
  "أسيوط", "بني سويف", "بورسعيد", "دمياط", "الشرقية",
  "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر", "قنا",
  "شمال سيناء", "سوهاج",
];

export interface OrderItem {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  isCart?: boolean;
  cartItems?: Array<{ name: string; size: string; color: string; quantity: number; price: number }>;
}

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderItem: OrderItem | null;
  onOrderConfirmed?: () => void;
}

type Step = "address" | "summary";

function getSavedAddress(phone?: string, email?: string): { governorate: string; address: string } | null {
  try {
    const key = phone || email || "";
    if (!key) return null;
    const stored = localStorage.getItem(`onyx_profile_${key}`);
    if (!stored) return null;
    const profile = JSON.parse(stored);
    if (profile.governorate || profile.address) {
      return { governorate: profile.governorate || "", address: profile.address || "" };
    }
    return null;
  } catch {
    return null;
  }
}

function saveAddressToProfile(phone?: string, email?: string, governorate?: string, address?: string) {
  try {
    const key = phone || email || "";
    if (!key) return;
    const stored = localStorage.getItem(`onyx_profile_${key}`);
    const profile = stored ? JSON.parse(stored) : {};
    profile.governorate = governorate || profile.governorate;
    profile.address = address || profile.address;
    localStorage.setItem(`onyx_profile_${key}`, JSON.stringify(profile));
  } catch {}
}

export function OrderModal({ isOpen, onClose, orderItem, onOrderConfirmed }: OrderModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("address");
  const [governorate, setGovernorate] = useState("");
  const [govOpen, setGovOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [autoFilled, setAutoFilled] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      const saved = getSavedAddress(user.phone, user.email);
      if (saved && !autoFilled) {
        if (saved.governorate) setGovernorate(saved.governorate);
        if (saved.address) setAddress(saved.address);
        setAutoFilled(true);
      }
    }
  }, [isOpen, user, autoFilled]);

  const handleClose = () => {
    setStep("address");
    setGovernorate("");
    setAddress("");
    setError("");
    setGovOpen(false);
    setAutoFilled(false);
    onClose();
  };

  const handleContinue = () => {
    if (!governorate) { setError("يرجى اختيار المحافظة"); return; }
    if (!address.trim() || address.trim().length < 10) { setError("يرجى كتابة العنوان بالتفصيل (الشارع والمنطقة)"); return; }
    setError("");
    setStep("summary");
  };

  const handleConfirmOrder = () => {
    if (!orderItem || !user) return;

    const total = orderItem.isCart && orderItem.cartItems
      ? orderItem.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
      : orderItem.price * orderItem.quantity;

    saveOrder({
      userName: user.name,
      userPhone: user.phone,
      userEmail: user.email,
      productName: orderItem.isCart ? (orderItem.cartItems?.map(i => i.name).join("، ") || "") : orderItem.name,
      size: orderItem.isCart ? "" : orderItem.size,
      color: orderItem.isCart ? "" : orderItem.color,
      quantity: orderItem.isCart ? (orderItem.cartItems?.reduce((s, i) => s + i.quantity, 0) || 0) : orderItem.quantity,
      price: orderItem.isCart ? 0 : orderItem.price,
      total,
      governorate,
      address,
      isCart: !!orderItem.isCart,
      cartItems: orderItem.cartItems,
    });

    saveAddressToProfile(user.phone, user.email, governorate, address);

    let orderLines = "";
    if (orderItem.isCart && orderItem.cartItems) {
      orderLines = orderItem.cartItems.map(item =>
        `• ${item.name} | المقاس: ${item.size} | اللون: ${item.color} | الكمية: ${item.quantity} | ${(item.price * item.quantity).toLocaleString()} جنيه`
      ).join("\n");
    } else {
      orderLines = `• ${orderItem.name} | المقاس: ${orderItem.size} | اللون: ${orderItem.color} | الكمية: ${orderItem.quantity} | ${(orderItem.price * orderItem.quantity).toLocaleString()} جنيه`;
    }

    const message = encodeURIComponent(
      `مرحبا، أريد طلب من ONYX Store:\n\n` +
      `👤 الاسم: ${user.name}\n` +
      `📱 الهاتف: ${user.phone || user.email || "غير محدد"}\n\n` +
      `🛍️ الطلب:\n${orderLines}\n\n` +
      `💰 الإجمالي: ${total.toLocaleString()} جنيه\n\n` +
      `📍 المحافظة: ${governorate}\n` +
      `🏠 العنوان: ${address}`
    );

    const currentOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    localStorage.setItem("onyx_orders", (currentOrders + 1).toString());
    window.dispatchEvent(new Event("onyx_order_placed"));

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    onOrderConfirmed?.();
    handleClose();
  };

  const total = orderItem
    ? orderItem.isCart && orderItem.cartItems
      ? orderItem.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
      : orderItem.price * orderItem.quantity
    : 0;

  if (!isOpen || !orderItem) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[180] flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.25 }}
          className="bg-zinc-950 border border-white/10 w-full max-w-md relative overflow-visible"
          onClick={e => e.stopPropagation()}
          dir="rtl"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />

          <button onClick={handleClose} className="absolute top-4 left-4 text-white/40 hover:text-white transition-colors z-10">
            <X size={20} />
          </button>

          <div className="p-8">
            {step === "address" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-3">
                    <MapPin size={20} className="text-green-400" />
                  </div>
                  <h2 className="text-xl font-black text-white uppercase tracking-wider">عنوان التوصيل</h2>
                  <p className="text-white/40 text-sm mt-1">أدخل عنوانك لإتمام الطلب</p>
                  {autoFilled && (governorate || address) && (
                    <div className="mt-3 bg-green-900/30 border border-green-700/40 px-3 py-2 text-green-400 text-xs font-bold rounded">
                      ✓ تم ملء العنوان تلقائياً من بياناتك السابقة
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">المحافظة <span className="text-red-400">*</span></label>
                  <button
                    type="button"
                    onClick={() => setGovOpen(!govOpen)}
                    className={`w-full flex items-center justify-between bg-black border px-4 py-3 text-right transition-colors ${governorate ? "border-white/40 text-white" : "border-white/20 text-white/30"}`}
                  >
                    <span>{governorate || "اختر المحافظة"}</span>
                    <ChevronDown size={16} className={`transition-transform ${govOpen ? "rotate-180" : ""}`} />
                  </button>
                  {govOpen && (
                    <div className="absolute top-full left-0 right-0 z-[300] bg-zinc-900 border border-white/20 max-h-52 overflow-y-auto mt-1 shadow-2xl">
                      {EGYPT_GOVERNORATES.map(gov => (
                        <button
                          key={gov}
                          type="button"
                          onClick={() => { setGovernorate(gov); setGovOpen(false); setError(""); }}
                          className={`w-full text-right px-4 py-2.5 text-sm hover:bg-white/10 transition-colors ${governorate === gov ? "text-white font-bold bg-white/5" : "text-white/70"}`}
                        >
                          {gov}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">العنوان بالتفصيل <span className="text-red-400">*</span></label>
                  <textarea
                    value={address}
                    onChange={e => { setAddress(e.target.value); setError(""); }}
                    placeholder="الشارع - المنطقة - أقرب علامة مميزة"
                    rows={3}
                    className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors resize-none text-sm leading-relaxed"
                  />
                </div>

                {error && <p className="text-red-400 text-xs text-center">{error}</p>}

                <button onClick={handleContinue} className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors">
                  متابعة
                </button>
              </motion.div>
            )}

            {step === "summary" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle size={20} className="text-green-400" />
                  </div>
                  <h2 className="text-xl font-black text-white uppercase tracking-wider">ملخص الطلب</h2>
                  <p className="text-white/40 text-sm mt-1">تأكد من بيانات طلبك</p>
                </div>

                <div className="bg-zinc-900 border border-white/10 p-5 space-y-4">
                  <div className="pb-3 border-b border-white/10">
                    <p className="text-xs uppercase tracking-widest text-white/40 mb-2">بياناتك</p>
                    <p className="text-white font-bold">{user?.name}</p>
                    <p className="text-white/50 text-sm">{user?.phone || user?.email}</p>
                  </div>
                  <div className="pb-3 border-b border-white/10">
                    <p className="text-xs uppercase tracking-widest text-white/40 mb-2">الطلب</p>
                    {orderItem.isCart && orderItem.cartItems ? (
                      <div className="space-y-2">
                        {orderItem.cartItems.map((item, i) => (
                          <div key={i} className="flex justify-between items-start">
                            <div>
                              <p className="text-white text-sm font-bold">{item.name}</p>
                              <p className="text-white/40 text-xs">{item.size} · {item.color} · الكمية: {item.quantity}</p>
                            </div>
                            <p className="text-white text-sm font-bold">{(item.price * item.quantity).toLocaleString()} EGP</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div>
                        <p className="text-white font-bold">{orderItem.name}</p>
                        <p className="text-white/40 text-sm">{orderItem.size} · {orderItem.color} · الكمية: {orderItem.quantity}</p>
                      </div>
                    )}
                  </div>
                  <div className="pb-3 border-b border-white/10">
                    <p className="text-xs uppercase tracking-widest text-white/40 mb-2">العنوان</p>
                    <p className="text-white font-bold">{governorate}</p>
                    <p className="text-white/60 text-sm mt-1">{address}</p>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/40 uppercase tracking-widest text-xs">الإجمالي</span>
                    <span className="text-white text-xl font-black">{total.toLocaleString()} EGP</span>
                  </div>
                </div>

                <button
                  onClick={handleConfirmOrder}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest py-4 transition-colors flex items-center justify-center gap-3"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  إرسال الطلب عبر واتساب
                </button>

                <button
                  onClick={() => setStep("address")}
                  className="w-full border border-white/20 text-white/60 hover:text-white font-bold uppercase tracking-widest py-2 text-xs transition-colors"
                >
                  تعديل العنوان
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
