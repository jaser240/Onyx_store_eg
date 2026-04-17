import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingCart } from "lucide-react";
import {
  trackVisit,
  getVisitCount,
  getSessionSeconds,
  getAbandonedCartAge,
  hasAbandonedCartBeenNotified,
  markAbandonedCartNotified,
} from "@/lib/behavior";
import { useCart } from "@/hooks/useCart";

interface SmartNotification {
  id: string;
  text: string;
  emoji: string;
  color: string;
  action?: { label: string; onClick: () => void };
}

export function SmartBehavior() {
  const { items, count, openCart } = useCart();
  const [notification, setNotification] = useState<SmartNotification | null>(null);
  const [visible, setVisible] = useState(false);
  const [shownIds, setShownIds] = useState<Set<string>>(new Set());

  const show = useCallback((n: SmartNotification) => {
    if (shownIds.has(n.id)) return;
    setShownIds(prev => new Set([...prev, n.id]));
    setNotification(n);
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(t);
  }, [shownIds]);

  useEffect(() => {
    const visits = trackVisit();

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (visits === 2) {
      timers.push(setTimeout(() => show({
        id: "return_visit",
        emoji: "👀",
        text: "رجعت تاني! يسعدنا نشوفك من تاني 😊",
        color: "border-l-blue-500",
      }), 3000));
    }

    if (visits >= 3) {
      timers.push(setTimeout(() => show({
        id: "loyal_visitor",
        emoji: "🔥",
        text: "عميل متميز! لك خصوصية عندنا دايمًا ❤️",
        color: "border-l-orange-500",
      }), 3000));
    }

    const sessionTimer = setTimeout(() => {
      if (getSessionSeconds() >= 25) {
        show({
          id: "long_session",
          emoji: "💎",
          text: "خد وقتك في التصفح — متجرنا كله ليك 🛍️",
          color: "border-l-purple-500",
        });
      }
    }, 32000);
    timers.push(sessionTimer);

    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (count === 0) return;

    const cartAgeMinutes = getAbandonedCartAge();
    if (cartAgeMinutes !== null && cartAgeMinutes >= 20 && !hasAbandonedCartBeenNotified()) {
      markAbandonedCartNotified();
      show({
        id: "abandoned_cart",
        emoji: "🛒",
        text: `نسيت حاجة في السلة 👀 عندك ${count} ${count === 1 ? "منتج" : "منتجات"} في انتظارك!`,
        color: "border-l-green-500",
        action: { label: "كمّل شراءك", onClick: openCart },
      });
    }
  }, [count]);

  if (!notification) return null;

  return (
    <div className="fixed bottom-[5.5rem] start-4 z-[55] max-w-xs pointer-events-none">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: 16, x: -10 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`pointer-events-auto bg-zinc-900/97 backdrop-blur-sm border border-zinc-700/60 border-s-2 ${notification.color} shadow-2xl px-4 py-3 flex items-start gap-3`}
          >
            <span className="text-lg leading-none flex-shrink-0 mt-0.5">{notification.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium leading-snug">{notification.text}</p>
              {notification.action && (
                <button
                  onClick={() => { notification.action!.onClick(); setVisible(false); }}
                  className="mt-2 text-xs font-black uppercase tracking-widest text-white bg-white/15 hover:bg-white/25 px-3 py-1.5 transition-colors flex items-center gap-1.5"
                >
                  <ShoppingCart size={11} />
                  {notification.action.label}
                </button>
              )}
            </div>
            <button
              onClick={() => setVisible(false)}
              className="text-zinc-500 hover:text-white transition-colors mt-0.5 flex-shrink-0"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
