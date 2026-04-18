import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, ShoppingCart, Eye, Loader2, Sparkles, KeyRound, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { getAllLocalProducts } from "@/lib/localProducts";
import { getVisitCount, getAbandonedCartAge } from "@/lib/behavior";
import { useLocation } from "wouter";

const BASE_URL = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const CONV_KEY = "onyx_ai_conversation_id";
const AI_METRICS_KEY = "onyx_ai_metrics";
const AI_DAILY_LIMIT_KEY = "onyx_ai_daily_limit";
const DAILY_LIMIT = 10;

interface Message {
  role: "user" | "assistant";
  content: string;
  products?: ProductResult[];
  addToCartAction?: { id: number; name: string; price: number };
  isStreaming?: boolean;
}

interface ProductResult {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  inStock: boolean;
  category: string;
}

function getDailyUsage(): { count: number; date: string } {
  try {
    const raw = localStorage.getItem(AI_DAILY_LIMIT_KEY);
    if (!raw) return { count: 0, date: new Date().toDateString() };
    return JSON.parse(raw);
  } catch { return { count: 0, date: new Date().toDateString() }; }
}

function incrementDailyUsage(): number {
  const usage = getDailyUsage();
  const today = new Date().toDateString();
  const count = usage.date === today ? usage.count + 1 : 1;
  localStorage.setItem(AI_DAILY_LIMIT_KEY, JSON.stringify({ count, date: today }));
  return count;
}

function getRemainingMessages(): number {
  const usage = getDailyUsage();
  const today = new Date().toDateString();
  if (usage.date !== today) return DAILY_LIMIT;
  return Math.max(0, DAILY_LIMIT - usage.count);
}

function getAIMetrics() {
  try { return JSON.parse(localStorage.getItem(AI_METRICS_KEY) || "{}"); } catch { return {}; }
}
function trackAIUsage() {
  const m = getAIMetrics();
  m.sessions = (m.sessions || 0) + 1;
  m.lastUsed = new Date().toISOString();
  localStorage.setItem(AI_METRICS_KEY, JSON.stringify(m));
}
function trackAIOrder() {
  const m = getAIMetrics();
  m.orders = (m.orders || 0) + 1;
  localStorage.setItem(AI_METRICS_KEY, JSON.stringify(m));
}
export { getAIMetrics, trackAIOrder };

function parseAIMessage(text: string, allProducts: ProductResult[]): {
  cleanText: string;
  products?: ProductResult[];
  addToCartAction?: { id: number; name: string; price: number };
} {
  let cleanText = text;
  let products: ProductResult[] | undefined;
  let addToCartAction: { id: number; name: string; price: number } | undefined;

  const productMatch = text.match(/PRODUCTS:\[([^\]]*)\]/);
  if (productMatch) {
    try {
      const ids: number[] = JSON.parse(`[${productMatch[1]}]`).map((o: { id?: number } | number) =>
        typeof o === "number" ? o : o.id
      );
      products = ids
        .map(id => allProducts.find(p => p.id === id))
        .filter(Boolean) as ProductResult[];
    } catch {}
    cleanText = cleanText.replace(/PRODUCTS:\[([^\]]*)\]/, "").trim();
  }

  const cartMatch = text.match(/ADD_TO_CART:\{([^}]*)\}/);
  if (cartMatch) {
    try {
      addToCartAction = JSON.parse(`{${cartMatch[1]}}`);
    } catch {}
    cleanText = cleanText.replace(/ADD_TO_CART:\{([^}]*)\}/, "").trim();
  }

  return { cleanText, products, addToCartAction };
}

function ProductCard({ product, onNavigate, onAddToCart }: {
  product: ProductResult;
  onNavigate: (id: number) => void;
  onAddToCart: (product: ProductResult) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm"
    >
      <div className="aspect-square bg-gray-100 overflow-hidden cursor-pointer" onClick={() => onNavigate(product.id)}>
        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-200" />
      </div>
      <div className="p-2.5">
        <p className="font-bold text-gray-900 text-xs line-clamp-1">{product.name}</p>
        <p className="font-black text-gray-900 text-sm mt-0.5">{product.price.toLocaleString()} EGP</p>
        <div className="flex gap-1.5 mt-2">
          <button
            onClick={() => onAddToCart(product)}
            disabled={!product.inStock}
            className="flex-1 bg-black text-white text-xs font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 hover:bg-gray-800 transition-colors disabled:opacity-40"
          >
            <ShoppingCart size={11} />
            {product.inStock ? "أضف للسلة" : "نفد"}
          </button>
          <button
            onClick={() => onNavigate(product.id)}
            className="px-2 bg-gray-100 text-gray-700 text-xs font-bold py-1.5 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Eye size={11} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3.5 py-2.5">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-white/70 rounded-full"
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

export default function AIChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [convId, setConvId] = useState<string | null>(null);
  const [showBubble, setShowBubble] = useState(false);
  const [proactiveSent, setProactiveSent] = useState(false);
  const [showProactive, setShowProactive] = useState(false);
  const [proactiveText, setProactiveText] = useState("");
  const [remaining, setRemaining] = useState(getRemainingMessages());
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyInputs, setKeyInputs] = useState<string[]>(Array(10).fill(""));
  const [savingKeys, setSavingKeys] = useState(false);
  const [keysSaved, setKeysSaved] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const { addItem, items: cartItems } = useCart();
  const [, navigate] = useLocation();

  const allProducts = getAllLocalProducts().map(p => ({
    id: p.id,
    name: p.name,
    price: p.price,
    imageUrl: p.imageUrl,
    inStock: p.inStock,
    category: p.category,
    section: p.section,
  }));

  useEffect(() => {
    const t = setTimeout(() => setShowBubble(true), 2000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!proactiveSent && showBubble) {
      const visitCount = getVisitCount();
      const abandonedAge = getAbandonedCartAge();
      let text = "";
      if (abandonedAge && abandonedAge > 20) {
        text = "👀 لاحظت إنك سبت حاجة في السلة… تحب أكملها معاك؟";
      } else if (visitCount > 3 && user?.name) {
        text = `أهلاً ${user.name}! 🔥 في كولكشن جديد وصل، تحب أشوفه معاك؟`;
      } else if (visitCount > 1) {
        text = "حاسس إنك محتار… أختارلك حاجة؟ 😏";
      } else {
        text = "أهلاً بيك 👀 عايز أساعدك تختار حاجة جامدة؟";
      }
      const t = setTimeout(() => {
        setProactiveText(text);
        setShowProactive(true);
        setProactiveSent(true);
      }, 5000);
      return () => clearTimeout(t);
    }
  }, [showBubble, proactiveSent, user]);

  const ensureConversation = useCallback(async (): Promise<string> => {
    const stored = localStorage.getItem(CONV_KEY);
    const storedNum = Number(stored);
    if (stored && Number.isInteger(storedNum) && storedNum > 0) {
      console.log("[ONYX AI] Using stored conv id:", storedNum);
      setConvId(String(storedNum));
      return String(storedNum);
    }
    if (stored) {
      console.warn("[ONYX AI] Stale/invalid conv id in storage:", stored, "— creating new conversation");
      localStorage.removeItem(CONV_KEY);
    }
    console.log("[ONYX AI] Creating new conversation...");
    const res = await fetch(`${BASE_URL}/api/ai/conversations`, { method: "POST", headers: { "Content-Type": "application/json" } });
    const data = await res.json();
    if (!data.id || isNaN(Number(data.id))) throw new Error("Failed to create conversation: " + JSON.stringify(data));
    localStorage.setItem(CONV_KEY, String(data.id));
    setConvId(String(data.id));
    console.log("[ONYX AI] New conversation created, id:", data.id);
    return String(data.id);
  }, []);

  const saveKeys = useCallback(async () => {
    const validKeys = keyInputs.filter(k => k.trim().length > 10);
    if (validKeys.length === 0) return;
    setSavingKeys(true);
    console.log("[ONYX AI] Saving", validKeys.length, "key(s) to server...");
    try {
      const res = await fetch(`${BASE_URL}/api/ai/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys: validKeys }),
      });
      const data = await res.json();
      console.log("[ONYX AI] Keys saved:", data);
      setKeysSaved(true);
      setShowKeyInput(false);
      setTimeout(() => setKeysSaved(false), 3000);
    } catch (err) {
      console.error("[ONYX AI] Failed to save keys:", err);
    } finally {
      setSavingKeys(false);
    }
  }, [keyInputs]);

  const checkKeyStatus = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/ai/status`);
      const data = await res.json();
      console.log("[ONYX AI] Key status:", data);
      if (!data.hasKeys) {
        console.warn("[ONYX AI] No keys found — showing key input panel");
        setShowKeyInput(true);
      }
    } catch (err) {
      console.error("[ONYX AI] Could not check key status:", err);
    }
  }, []);

  const openChat = useCallback(async () => {
    setOpen(true);
    setShowProactive(false);
    trackAIUsage();
    setRemaining(getRemainingMessages());
    checkKeyStatus();
    if (msgs.length === 0) {
      const greeting = user?.name
        ? `أهلاً ${user.name}! 👋 أنا ONYX AI، مساعدك الشخصي في المتجر. كيف أقدر أساعدك؟`
        : "أهلاً بيك! 👀 أنا ONYX AI، مساعدك الشخصي. عايز أساعدك تختار حاجة جامدة من كولكشننا؟";
      setMsgs([{ role: "assistant", content: greeting }]);
    }
    setTimeout(() => inputRef.current?.focus(), 300);
  }, [user, msgs.length, checkKeyStatus]);

  const sendMessage = useCallback(async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || streaming) return;

    if (remaining <= 0) {
      setMsgs(prev => [...prev, {
        role: "assistant",
        content: "⚠️ لقد وصلت للحد اليومي من الرسائل (10 رسائل). تقدر تكمل غداً!",
      }]);
      return;
    }

    setInput("");

    const userMsg: Message = { role: "user", content: msgText };
    setMsgs(prev => [...prev, userMsg]);
    setStreaming(true);

    const newCount = incrementDailyUsage();
    setRemaining(DAILY_LIMIT - newCount);

    console.log("[ONYX AI] 📨 Message sent:", msgText.slice(0, 60));
    const id = await ensureConversation();
    const streamMsg: Message = { role: "assistant", content: "", isStreaming: true };
    setMsgs(prev => [...prev, streamMsg]);

    try {
      console.log("[ONYX AI] 🚀 Request sent to Gemini via conv:", id);
      const res = await fetch(`${BASE_URL}/api/ai/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msgText,
          context: {
            userName: user?.name,
            products: allProducts,
            cartItems: cartItems.map(i => ({ name: i.name || "", price: i.price || 0, quantity: i.quantity })),
            visitCount: getVisitCount(),
            isReturningUser: getVisitCount() > 1,
            hasAbandonedCart: (getAbandonedCartAge() || 0) > 20,
          },
        }),
      });

      if (!res.ok && res.status !== 200) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${JSON.stringify(errData)}`);
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let serverError = "";

      outer: while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter(l => l.startsWith("data:"));
        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(5).trim());
            if (data.content) {
              fullText += data.content;
              setMsgs(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, content: fullText } : m));
            }
            if (data.error) { serverError = data.error; break outer; }
            if (data.done) { console.log("[ONYX AI] ✅ Response received, length:", fullText.length); break outer; }
          } catch {}
        }
      }

      if (serverError === "NO_KEYS") {
        setShowKeyInput(true);
        setMsgs(prev => prev.map((m, i) => i === prev.length - 1 ? {
          ...m, content: "⚠️ يرجى إدخال مفاتيح Gemini API لتفعيل الذكاء الاصطناعي", isStreaming: false,
        } : m));
      } else if (serverError) {
        console.error("[ONYX AI] Server error:", serverError);
        setMsgs(prev => prev.map((m, i) => i === prev.length - 1 ? {
          ...m, content: `⚠️ ${serverError}`, isStreaming: false,
        } : m));
      } else {
        const parsed = parseAIMessage(fullText, allProducts);
        setMsgs(prev => prev.map((m, i) => i === prev.length - 1 ? {
          ...m,
          content: parsed.cleanText,
          products: parsed.products,
          addToCartAction: parsed.addToCartAction,
          isStreaming: false,
        } : m));
        if (parsed.addToCartAction) {
          const prod = allProducts.find(p => p.id === parsed.addToCartAction!.id);
          if (prod) {
            addItem({ id: prod.id, quantity: 1, price: prod.price, name: prod.name, imageUrl: prod.imageUrl, size: "", color: "" });
          }
        }
      }
    } catch {
      setMsgs(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, content: "حدث خطأ، حاول تاني 🙏", isStreaming: false } : m));
    } finally {
      setStreaming(false);
    }
  }, [input, streaming, remaining, ensureConversation, user, allProducts, cartItems, addItem]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const handleAddToCart = (product: ProductResult) => {
    addItem({ id: product.id, quantity: 1, price: product.price, name: product.name, imageUrl: product.imageUrl, size: "", color: "" });
    trackAIOrder();
    sendMessage(`أضفت "${product.name}" للسلة 🛒`);
  };

  const handleNavigate = (id: number) => {
    navigate(`/product/${id}`);
    setOpen(false);
  };

  const quickReplies = [
    "عايز هودي 🧥", "الأرخص 💸", "الأكثر مبيعاً 🔥", "كولكشن جديد ✨"
  ];

  return (
    <>
      <AnimatePresence>
        {showProactive && !open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 left-4 right-4 sm:left-auto sm:right-24 sm:w-72 z-[200] bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 cursor-pointer"
            onClick={openChat}
          >
            <button onClick={(e) => { e.stopPropagation(); setShowProactive(false); }} className="absolute top-2 left-2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center flex-shrink-0">
                <Sparkles size={14} className="text-white" />
              </div>
              <p className="text-sm font-bold text-gray-900 leading-relaxed" dir="rtl">{proactiveText}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBubble && !open && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={openChat}
            className="fixed bottom-6 left-6 z-[200] w-14 h-14 bg-black rounded-full flex items-center justify-center shadow-2xl"
          >
            <MessageCircle size={24} className="text-white" />
            {showProactive && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-pulse" />
            )}
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[195] bg-black/40 sm:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ type: "spring", stiffness: 350, damping: 32 }}
              className="fixed z-[200] flex flex-col bg-white shadow-2xl border border-gray-100 overflow-hidden"
              style={{
                bottom: 0,
                left: 0,
                right: 0,
                height: "85dvh",
                maxHeight: "620px",
                borderRadius: "1.5rem 1.5rem 0 0",
              }}
              dir="rtl"
            >
              <div className="bg-black px-4 py-3.5 flex items-center gap-3 flex-shrink-0 rounded-tl-3xl rounded-tr-3xl">
                <div className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center">
                  <Sparkles size={16} className="text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-black text-sm">ONYX AI</p>
                  <div className="flex items-center gap-2">
                    <span className="text-white/50 text-xs">مساعدك الذكي 🤖</span>
                    <span className="text-white/30 text-xs">|</span>
                    <span className={`text-xs font-bold ${remaining <= 2 ? "text-red-400" : "text-white/40"}`}>
                      {remaining} رسائل متبقية
                    </span>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <AnimatePresence>
                {showKeyInput && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden flex-shrink-0"
                  >
                    <div className="bg-amber-50 border-b border-amber-200 px-4 py-4" dir="rtl">
                      <div className="flex items-center gap-2 mb-3">
                        <KeyRound size={16} className="text-amber-600" />
                        <p className="text-amber-800 font-bold text-sm">يرجى إدخال مفاتيح Gemini API لتفعيل الذكاء الاصطناعي</p>
                        <button onClick={() => setShowKeyInput(false)} className="mr-auto text-amber-400 hover:text-amber-600">
                          <X size={14} />
                        </button>
                      </div>
                      <p className="text-amber-600 text-xs mb-3">احصل على مفاتيحك مجاناً من: <span className="font-mono font-bold">aistudio.google.com</span></p>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {keyInputs.map((val, idx) => (
                          <input
                            key={idx}
                            type="password"
                            placeholder={`Key ${idx + 1} — AIza...`}
                            value={val}
                            onChange={e => setKeyInputs(prev => prev.map((k, i) => i === idx ? e.target.value : k))}
                            className="w-full bg-white border border-amber-200 rounded-lg px-3 py-1.5 text-xs font-mono text-gray-800 outline-none focus:border-amber-400 placeholder-gray-300"
                            dir="ltr"
                          />
                        ))}
                      </div>
                      <button
                        onClick={saveKeys}
                        disabled={savingKeys || keyInputs.every(k => !k.trim())}
                        className="mt-3 w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        {savingKeys ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                        {savingKeys ? "جاري الحفظ..." : "حفظ المفاتيح وتفعيل AI"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {keysSaved && (
                <div className="mx-3 mt-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2 text-center flex-shrink-0">
                  <p className="text-green-700 text-xs font-bold">✅ تم تفعيل الذكاء الاصطناعي بنجاح!</p>
                </div>
              )}

              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
                {msgs.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(i * 0.05, 0.2) }}
                    className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"} items-end gap-2`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 bg-black rounded-full flex items-center justify-center flex-shrink-0 mb-1">
                        <Sparkles size={10} className="text-white" />
                      </div>
                    )}
                    <div className={`max-w-[82%] ${msg.role === "user" ? "order-first" : ""}`}>
                      {(msg.content || msg.isStreaming) && (
                        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-gray-100 text-gray-900 rounded-bl-sm"
                            : "bg-black text-white rounded-br-sm"
                        }`}>
                          {msg.isStreaming && !msg.content ? (
                            <TypingDots />
                          ) : (
                            <>
                              {msg.content}
                              {msg.isStreaming && <span className="inline-block w-1 h-3 bg-white/70 rounded animate-pulse ml-1" />}
                            </>
                          )}
                        </div>
                      )}
                      {msg.products && msg.products.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {msg.products.slice(0, 4).map((p, pi) => (
                            <motion.div
                              key={p.id}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: pi * 0.08 }}
                            >
                              <ProductCard product={p} onNavigate={handleNavigate} onAddToCart={handleAddToCart} />
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {msgs.length <= 1 && (
                <div className="px-3 pb-2 flex gap-2 overflow-x-auto flex-shrink-0">
                  {quickReplies.map(q => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="flex-shrink-0 bg-gray-100 text-gray-800 text-xs font-bold px-3 py-2 rounded-full hover:bg-gray-200 transition-colors whitespace-nowrap"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {remaining <= 0 && (
                <div className="mx-3 mb-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center">
                  <p className="text-red-600 text-xs font-bold">⚠️ لقد وصلت للحد اليومي من الرسائل — يُعاد غداً</p>
                </div>
              )}

              <div className="px-3 pb-safe-area-inset-bottom pb-3 pt-2 border-t border-gray-100 flex-shrink-0">
                <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex gap-2">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder={remaining <= 0 ? "انتهت رسائلك اليومية" : "اكتب سؤالك هنا..."}
                    className="flex-1 bg-gray-100 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none"
                    disabled={streaming || remaining <= 0}
                    dir="rtl"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || streaming || remaining <= 0}
                    className="w-10 h-10 bg-black rounded-xl flex items-center justify-center disabled:opacity-40 hover:bg-gray-800 transition-colors flex-shrink-0"
                  >
                    {streaming ? <Loader2 size={16} className="text-white animate-spin" /> : <Send size={16} className="text-white" />}
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
