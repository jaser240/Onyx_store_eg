import { useState, useEffect } from "react";
import { X, MapPin, ChevronDown, CheckCircle, Phone, BadgePercent, Banknote, FileText } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { saveOrder } from "@/lib/orders";
import { InvoiceModal, InvoiceData } from "@/components/InvoiceModal";
import { redeemCoupon, validateCoupon, type Coupon } from "@/lib/coupons";
import {
  calculatePointsDiscount,
  getRewardsAccount,
  getRewardsSettings,
  processAffiliateForOrder,
  processRewardsForOrder,
  getPendingAffiliateId,
  getPendingAffiliateName,
} from "@/lib/rewards";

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
  deposit?: number;
  isCart?: boolean;
  cartItems?: Array<{ name: string; size: string; color: string; quantity: number; price: number; deposit?: number }>;
}

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderItem: OrderItem | null;
  onOrderConfirmed?: () => void;
}

type Step = "info" | "summary";

function getSavedProfile(phone?: string, email?: string) {
  try {
    const key = phone || email || "";
    if (!key) return null;
    const stored = localStorage.getItem(`onyx_profile_${key}`);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function saveProfile(key: string, data: Record<string, string>) {
  try {
    const existing = localStorage.getItem(`onyx_profile_${key}`);
    const profile = existing ? JSON.parse(existing) : {};
    localStorage.setItem(`onyx_profile_${key}`, JSON.stringify({ ...profile, ...data }));
  } catch {}
}

export function OrderModal({ isOpen, onClose, orderItem, onOrderConfirmed }: OrderModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("info");
  const [phone, setPhone] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [govOpen, setGovOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponOk, setCouponOk] = useState(false);
  const [pointsInput, setPointsInput] = useState("");
  const [pointsMessage, setPointsMessage] = useState("");
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [pointsDiscount, setPointsDiscount] = useState(0);

  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);

  const affiliateId = getPendingAffiliateId();
  const affiliateName = affiliateId ? getPendingAffiliateName() : "";

  const depositAmount = orderItem?.isCart
    ? (orderItem.cartItems?.reduce((sum, i) => sum + (i.deposit || 0), 0) || 0)
    : (orderItem?.deposit || 0);

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      if (user) {
        const saved = getSavedProfile(user.phone, user.email);
        if (user.phone && !phone) setPhone(user.phone);
        if (saved?.governorate && !governorate) setGovernorate(saved.governorate);
        if (saved?.address && !address) setAddress(saved.address);
      }
    }
  }, [isOpen, user]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setStep("info");
      setGovernorate("");
      setAddress("");
      setPhone(user?.phone || "");
      setError("");
      setGovOpen(false);
      setCouponInput("");
      setAppliedCoupon(null);
      setCouponMessage("");
      setCouponOk(false);
      setPointsInput("");
      setPointsMessage("");
      setPointsToRedeem(0);
      setPointsDiscount(0);
      onClose();
    }, 300);
  };

  const handleContinue = () => {
    if (!phone.trim() || phone.trim().length < 10) { setError("يرجى إدخال رقم هاتف صحيح (10 أرقام على الأقل)"); return; }
    if (!governorate) { setError("يرجى اختيار المحافظة"); return; }
    if (!address.trim() || address.trim().length < 10) { setError("يرجى كتابة العنوان بالتفصيل (الشارع والمنطقة)"); return; }
    setError("");
    setStep("summary");
  };

  const handleConfirmOrder = () => {
    if (!orderItem) return;

    const userName = user?.name || "عميل";
    const subtotal = orderItem.isCart && orderItem.cartItems
      ? orderItem.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
      : orderItem.price * orderItem.quantity;
    const discountAmount = appliedCoupon ? Math.round(subtotal * (appliedCoupon.discountPercent / 100)) : 0;
    const totalAfterCoupon = Math.max(0, subtotal - discountAmount);
    const finalPoints = calculatePointsDiscount(pointsToRedeem, totalAfterCoupon, user);
    const total = Math.max(0, totalAfterCoupon - finalPoints.discountAmount);
    const settings = getRewardsSettings();
    const pointsEarned = Math.floor(total / settings.pointsPerAmount);

    const pendingAffId = getPendingAffiliateId();
    const pendingAffName = pendingAffId ? getPendingAffiliateName() : "بدون مسوق";

    const savedOrder = saveOrder({
      userName,
      userPhone: phone,
      userEmail: user?.email,
      productName: orderItem.isCart ? (orderItem.cartItems?.map(i => i.name).join("، ") || "") : orderItem.name,
      size: orderItem.isCart ? "" : orderItem.size,
      color: orderItem.isCart ? "" : orderItem.color,
      quantity: orderItem.isCart ? (orderItem.cartItems?.reduce((s, i) => s + i.quantity, 0) || 0) : orderItem.quantity,
      price: orderItem.isCart ? 0 : orderItem.price,
      subtotal,
      couponCode: appliedCoupon?.code,
      discountPercent: appliedCoupon?.discountPercent,
      discountAmount,
      pointsRedeemed: finalPoints.points,
      pointsDiscount: finalPoints.discountAmount,
      pointsEarned,
      pointsConfirmed: false,
      depositAmount,
      affiliateName: pendingAffId ? pendingAffName : "بدون مسوق",
      total,
      governorate,
      address,
      isCart: !!orderItem.isCart,
      cartItems: orderItem.cartItems,
    });

    const profileKey = phone || user?.email || "";
    if (profileKey) saveProfile(profileKey, { governorate, address, phone });
    if (appliedCoupon) redeemCoupon(appliedCoupon.code);
    if (savedOrder) {
      processRewardsForOrder({
        user,
        orderId: savedOrder.id,
        orderTotal: total,
        pointsRedeemed: finalPoints.points,
        pointsDiscount: finalPoints.discountAmount,
      });
      const affiliate = processAffiliateForOrder({ buyer: user, orderId: savedOrder.id, orderTotal: total });
      if (affiliate) {
        const orders = JSON.parse(localStorage.getItem("onyx_orders_list") || "[]");
        localStorage.setItem("onyx_orders_list", JSON.stringify(orders.map((order: any) => order.id === savedOrder.id ? {
          ...order,
          referrerId: affiliate.referrerId,
          affiliateName: affiliate.referrerName,
          affiliateCommission: affiliate.commission,
        } : order)));
      }
    }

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
      `👤 الاسم: ${userName}\n` +
      `📱 الهاتف: ${phone}\n\n` +
      `🛍️ الطلب:\n${orderLines}\n\n` +
      `💵 قبل الخصم: ${subtotal.toLocaleString()} جنيه\n` +
      (appliedCoupon ? `🏷️ كود الخصم: ${appliedCoupon.code} (${appliedCoupon.discountPercent}%)\n` : "") +
      (discountAmount > 0 ? `💸 قيمة الخصم: ${discountAmount.toLocaleString()} جنيه\n` : "") +
      (finalPoints.points > 0 ? `💎 نقاط مستخدمة: ${finalPoints.points} نقطة (-${finalPoints.discountAmount.toLocaleString()} جنيه)\n` : "") +
      `💰 الإجمالي: ${total.toLocaleString()} جنيه\n` +
      (depositAmount > 0 ? `💳 العربون المطلوب: ${depositAmount.toLocaleString()} جنيه\n` : "") +
      `\n📍 المحافظة: ${governorate}\n` +
      `🏠 العنوان: ${address}\n\n` +
      `🤝 المسوق: ${pendingAffId ? pendingAffName : "بدون مسوق"}`
    );

    const currentOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    localStorage.setItem("onyx_orders", (currentOrders + 1).toString());
    window.dispatchEvent(new Event("onyx_order_placed"));

    const invoiceItems = orderItem?.isCart && orderItem.cartItems
      ? orderItem.cartItems.map(i => ({ name: i.name, size: i.size, color: i.color, quantity: i.quantity, price: i.price }))
      : [{ name: orderItem?.name || "", size: orderItem?.size || "", color: orderItem?.color || "", quantity: orderItem?.quantity || 1, price: orderItem?.price || 0 }];

    const invoice: InvoiceData = {
      orderId: savedOrder?.id || `ORD-${Date.now()}`,
      date: new Date().toISOString(),
      customerName: userName,
      customerPhone: phone,
      governorate,
      address,
      items: invoiceItems,
      subtotal,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      couponCode: appliedCoupon?.code,
      pointsDiscount: finalPoints.discountAmount > 0 ? finalPoints.discountAmount : undefined,
      depositAmount: depositAmount > 0 ? depositAmount : undefined,
      total,
      affiliateName: pendingAffId ? pendingAffName : undefined,
    };

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    onOrderConfirmed?.();
    setInvoiceData(invoice);
    handleClose();
    setTimeout(() => setInvoiceOpen(true), 350);
  };

  const subtotal = orderItem
    ? orderItem.isCart && orderItem.cartItems
      ? orderItem.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
      : orderItem.price * orderItem.quantity
    : 0;
  const discountAmount = appliedCoupon ? Math.round(subtotal * (appliedCoupon.discountPercent / 100)) : 0;
  const totalAfterCoupon = Math.max(0, subtotal - discountAmount);
  const total = Math.max(0, totalAfterCoupon - pointsDiscount);
  const rewardsAccount = getRewardsAccount(user);
  const rewardsSettings = getRewardsSettings();
  const estimatedPointsEarned = Math.floor(total / rewardsSettings.pointsPerAmount);

  const handleApplyCoupon = () => {
    const result = validateCoupon(couponInput, subtotal);
    setCouponMessage(result.message);
    setCouponOk(result.valid);
    setAppliedCoupon(result.valid && result.coupon ? result.coupon : null);
    setPointsInput("");
    setPointsMessage("");
    setPointsToRedeem(0);
    setPointsDiscount(0);
  };

  const handleApplyPoints = () => {
    const result = calculatePointsDiscount(Number(pointsInput), totalAfterCoupon, user);
    if (!rewardsAccount) {
      setPointsMessage("سجّل الدخول لاستخدام النقاط");
      setPointsToRedeem(0);
      setPointsDiscount(0);
      return;
    }
    if (Number(pointsInput) <= 0) {
      setPointsMessage("اكتب عدد النقاط المطلوب استخدامه");
      setPointsToRedeem(0);
      setPointsDiscount(0);
      return;
    }
    setPointsToRedeem(result.points);
    setPointsDiscount(result.discountAmount);
    setPointsMessage(result.points > 0 ? `تم استخدام ${result.points} نقطة = خصم ${result.discountAmount.toLocaleString()} جنيه` : "لا توجد نقاط كافية أو إجمالي قابل للخصم");
  };

  return (
    <>
    {(isOpen || visible) && (
    <div
      className="fixed inset-0 z-[180] flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{
        backgroundColor: visible && isOpen ? "rgba(0,0,0,0.75)" : "rgba(0,0,0,0)",
        transition: "background-color 0.3s ease",
        backdropFilter: visible && isOpen ? "blur(4px)" : "none",
        pointerEvents: visible && isOpen ? "auto" : "none",
      }}
      onClick={handleClose}
    >
      <div
        className="bg-zinc-950 border border-white/10 w-full sm:max-w-md relative overflow-hidden rounded-t-2xl sm:rounded-2xl"
        style={{
          transform: visible && isOpen ? "translateY(0)" : "translateY(100%)",
          transition: "transform 0.35s cubic-bezier(0.33,1,0.68,1)",
          maxHeight: "92vh",
          overflowY: "auto",
        }}
        onClick={e => e.stopPropagation()}
        dir="rtl"
      >
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-white/20 rounded-full" />
        </div>

        <button onClick={handleClose} className="absolute top-4 left-4 text-white/40 hover:text-white transition-colors z-10">
          <X size={20} />
        </button>

        <div className="p-6 sm:p-8">
          {step === "info" && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-3 rounded-xl">
                  <MapPin size={20} className="text-green-400" />
                </div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider">بيانات التوصيل</h2>
                <p className="text-white/40 text-sm mt-1">أدخل بياناتك لإتمام الطلب</p>
              </div>

              {depositAmount > 0 && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-4 py-3 flex items-center gap-3">
                  <Banknote size={18} className="text-yellow-400 flex-shrink-0" />
                  <div>
                    <p className="text-yellow-300 text-sm font-bold">العربون المطلوب: {depositAmount.toLocaleString()} جنيه</p>
                    <p className="text-yellow-400/60 text-xs mt-0.5">يُدفع عند تأكيد الطلب</p>
                  </div>
                </div>
              )}

              {affiliateName && (
                <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
                  <span className="text-white/50 text-xs">🤝 تم التسجيل من رابط المسوق: <span className="text-white/80 font-bold">{affiliateName}</span></span>
                </div>
              )}

              <div>
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">
                  رقم الهاتف <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Phone size={15} className="absolute top-1/2 -translate-y-1/2 right-4 text-white/30" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => { setPhone(e.target.value); setError(""); }}
                    placeholder="01XXXXXXXXX"
                    dir="ltr"
                    className="w-full bg-black border border-white/20 text-white pr-10 pl-4 py-3 focus:outline-none focus:border-white/50 transition-colors text-sm"
                  />
                </div>
              </div>

              <div className="relative">
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">
                  المحافظة <span className="text-red-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setGovOpen(!govOpen)}
                  className={`w-full flex items-center justify-between bg-black border px-4 py-3 text-right transition-colors ${governorate ? "border-white/40 text-white" : "border-white/20 text-white/30"}`}
                >
                  <span>{governorate || "اختر المحافظة"}</span>
                  <ChevronDown size={16} className={`transition-transform duration-200 ${govOpen ? "rotate-180" : ""}`} />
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
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">
                  العنوان بالتفصيل <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={address}
                  onChange={e => { setAddress(e.target.value); setError(""); }}
                  placeholder="الشارع - المنطقة - أقرب علامة مميزة"
                  rows={3}
                  className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors resize-none text-sm leading-relaxed"
                />
              </div>

              {error && <p className="text-red-400 text-xs text-center bg-red-400/10 py-2 px-3">{error}</p>}

              <button
                onClick={handleContinue}
                className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-100 active:scale-[0.98] transition-all"
              >
                متابعة ←
              </button>
            </div>
          )}

          {step === "summary" && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-3 rounded-xl">
                  <CheckCircle size={20} className="text-green-400" />
                </div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider">ملخص الطلب</h2>
                <p className="text-white/40 text-sm mt-1">تأكد من بيانات طلبك</p>
              </div>

              <div className="bg-zinc-900 border border-white/10 divide-y divide-white/8">
                <div className="px-5 py-4">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">بيانات التواصل</p>
                  <p className="text-white font-bold">{user?.name || "عميل"}</p>
                  <p className="text-white/50 text-sm">{phone}</p>
                </div>
                <div className="px-5 py-4">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">الطلب</p>
                  {orderItem?.isCart && orderItem.cartItems ? (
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
                      <p className="text-white font-bold">{orderItem?.name}</p>
                      <p className="text-white/40 text-sm">{orderItem?.size} · {orderItem?.color} · الكمية: {orderItem?.quantity}</p>
                    </div>
                  )}
                </div>
                <div className="px-5 py-4">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">عنوان التوصيل</p>
                  <p className="text-white font-bold">{governorate}</p>
                  <p className="text-white/60 text-sm mt-1">{address}</p>
                </div>

                <div className="px-5 py-4 space-y-3">
                  <p className="text-xs uppercase tracking-widest text-white/40">كود الخصم</p>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <BadgePercent size={15} className="absolute top-1/2 -translate-y-1/2 right-3 text-white/30" />
                      <input
                        value={couponInput}
                        onChange={e => {
                          setCouponInput(e.target.value.toUpperCase());
                          setCouponMessage("");
                          setCouponOk(false);
                          setAppliedCoupon(null);
                        }}
                        placeholder="ONYX10"
                        className="w-full bg-black border border-white/20 text-white pr-9 pl-3 py-2.5 focus:outline-none focus:border-white/50 transition-colors text-sm"
                        dir="ltr"
                      />
                    </div>
                    <button onClick={handleApplyCoupon} className="bg-white text-black px-4 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-gray-100 transition-colors">
                      تطبيق
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={`text-xs ${couponOk ? "text-green-400" : "text-red-400"}`}>{couponMessage}</p>
                  )}
                </div>

                <div className="px-5 py-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-widest text-white/40">استخدام النقاط</p>
                    <p className="text-xs text-white/50">{rewardsAccount?.points || 0} نقطة متاحة</p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={pointsInput}
                      onChange={e => {
                        setPointsInput(e.target.value.replace(/\D/g, ""));
                        setPointsMessage("");
                        setPointsToRedeem(0);
                        setPointsDiscount(0);
                      }}
                      placeholder="100"
                      className="flex-1 bg-black border border-white/20 text-white px-3 py-2.5 focus:outline-none focus:border-white/50 transition-colors text-sm"
                      dir="ltr"
                    />
                    <button onClick={handleApplyPoints} className="bg-white text-black px-4 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-gray-100 transition-colors">
                      استخدام
                    </button>
                  </div>
                  <p className="text-[11px] text-white/40">كل نقطة = {rewardsSettings.pointValue} جنيه خصم</p>
                  {pointsMessage && (
                    <p className={`text-xs ${pointsToRedeem > 0 ? "text-green-400" : "text-red-400"}`}>{pointsMessage}</p>
                  )}
                </div>

                <div className="px-5 py-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-white/40 uppercase tracking-widest text-xs">قبل الخصم</span>
                    <span className="text-white/70 text-sm font-bold">{subtotal.toLocaleString()} EGP</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-green-400 uppercase tracking-widest text-xs">الخصم</span>
                      <span className="text-green-400 text-sm font-bold">- {discountAmount.toLocaleString()} EGP</span>
                    </div>
                  )}
                  {pointsDiscount > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-cyan-400 uppercase tracking-widest text-xs">النقاط</span>
                      <span className="text-cyan-400 text-sm font-bold">- {pointsDiscount.toLocaleString()} EGP</span>
                    </div>
                  )}
                  {estimatedPointsEarned > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-yellow-400 uppercase tracking-widest text-xs">نقاط مكتسبة (بعد موافقة الأدمن)</span>
                      <span className="text-yellow-400 text-sm font-bold">+ {estimatedPointsEarned} نقطة</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-white/10">
                    <span className="text-white/40 uppercase tracking-widest text-xs">الإجمالي</span>
                    <span className="text-white text-xl font-black">{total.toLocaleString()} EGP</span>
                  </div>
                  {depositAmount > 0 && (
                    <div className="flex justify-between items-center bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-3 py-2 mt-2">
                      <span className="text-yellow-400 text-xs font-bold flex items-center gap-1.5">
                        <Banknote size={13} /> العربون المطلوب
                      </span>
                      <span className="text-yellow-300 text-sm font-black">{depositAmount.toLocaleString()} EGP</span>
                    </div>
                  )}
                  {affiliateName && (
                    <div className="flex justify-between items-center pt-1">
                      <span className="text-white/30 text-xs">المسوق</span>
                      <span className="text-white/60 text-xs font-bold">{affiliateName}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleConfirmOrder}
                className="w-full bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest py-4 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle size={18} />
                تأكيد الطلب عبر واتساب
              </button>

              <button
                onClick={() => setStep("info")}
                className="w-full text-white/40 text-sm hover:text-white/70 transition-colors py-1"
              >
                ← تعديل البيانات
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    )}

    <InvoiceModal
      isOpen={invoiceOpen}
      onClose={() => setInvoiceOpen(false)}
      invoice={invoiceData}
    />
    </>
  );
}
