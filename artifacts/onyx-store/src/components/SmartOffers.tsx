import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

type Offer = {
  id: number;
  text: string;
  type: "discount" | "stock" | "viewers" | "order" | "shipping";
};

const CITIES_AR = ["القاهرة", "الإسكندرية", "الجيزة", "المنصورة", "طنطا", "الإسماعيلية", "الأسكندرية", "سوهاج"];
const CITIES_EN = ["Cairo", "Alexandria", "Giza", "Mansoura", "Tanta", "Ismailia", "Suez", "Aswan"];
const SHOW_INTERVAL = 28000;
const HIDE_AFTER = 7000;

export function SmartOffers() {
  const { t, lang } = useLanguage();
  const o = t.offers;
  const [current, setCurrent] = useState<Offer | null>(null);
  const [visible, setVisible] = useState(false);
  const [offerIndex, setOfferIndex] = useState(0);

  const getOffers = useCallback((): Offer[] => {
    const cities = lang === "ar" ? CITIES_AR : CITIES_EN;
    const city = cities[Math.floor(Math.random() * cities.length)];
    const viewers = Math.floor(Math.random() * 8) + 3;
    const stock = Math.floor(Math.random() * 4) + 1;
    const cityOrder = lang === "ar"
      ? `✅ حد من ${city} طلب للتو`
      : `✅ Someone from ${city} just ordered`;

    return [
      { id: 1, text: o.discount, type: "discount" },
      { id: 2, text: o.viewers(viewers), type: "viewers" },
      { id: 3, text: o.lastItems(stock), type: "stock" },
      { id: 4, text: cityOrder, type: "order" },
      { id: 5, text: o.freeShipping, type: "shipping" },
      { id: 6, text: o.limitedTime, type: "discount" },
    ];
  }, [lang, o]);

  useEffect(() => {
    const showNext = () => {
      const offers = getOffers();
      const idx = offerIndex % offers.length;
      setCurrent(offers[idx]);
      setVisible(true);
      setOfferIndex(i => i + 1);

      const hideTimer = setTimeout(() => setVisible(false), HIDE_AFTER);
      return hideTimer;
    };

    const initialDelay = setTimeout(() => {
      showNext();
    }, 5000);

    const interval = setInterval(() => {
      showNext();
    }, SHOW_INTERVAL);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
    };
  }, [getOffers, offerIndex]);

  const getBorderColor = (type: Offer["type"]) => {
    switch (type) {
      case "discount": return "border-l-orange-500";
      case "stock": return "border-l-red-500";
      case "viewers": return "border-l-blue-500";
      case "order": return "border-l-green-500";
      case "shipping": return "border-l-purple-500";
      default: return "border-l-white";
    }
  };

  if (!current) return null;

  return (
    <div className="fixed bottom-6 start-6 z-50 max-w-xs pointer-events-none">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={current.id + offerIndex}
            initial={{ opacity: 0, y: 20, x: lang === "ar" ? 20 : -20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`pointer-events-auto bg-zinc-900/95 backdrop-blur-sm border border-zinc-700 border-s-2 ${getBorderColor(current.type)} shadow-2xl px-4 py-3 flex items-start gap-3`}
          >
            <p className="text-white text-sm font-medium flex-1 leading-snug">{current.text}</p>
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
