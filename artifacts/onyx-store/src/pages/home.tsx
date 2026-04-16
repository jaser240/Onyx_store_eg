import { useGetFeaturedProducts, useGetLimitedEditionCountdown, useListProducts } from "@workspace/api-client-react";
import { getAllLocalProducts } from "@/lib/localProducts";
import { ProductCard } from "@/components/ProductCard";
import { SocialProof } from "@/components/SocialProof";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import heroImg from "@/assets/images/hero.png";

export default function Home() {
  const { data: featured, isLoading: apiLoading } = useGetFeaturedProducts();
  const { data: limited } = useGetLimitedEditionCountdown();
  const { data: allProducts } = useListProducts({});
  const { t } = useLanguage();
  const h = t.home;

  const { ids: recentIds } = useRecentlyViewed();

  const localProducts = useMemo(() => getAllLocalProducts(), []);

  const newCollectionProducts = useMemo(() => {
    if (featured?.newCollection?.length) return featured.newCollection;
    return localProducts.filter(p => p.section === "new_collection");
  }, [featured?.newCollection, localProducts]);

  const bestSellersProducts = useMemo(() => {
    if (featured?.bestSellers?.length) return featured.bestSellers;
    return localProducts.filter(p => p.section === "best_sellers");
  }, [featured?.bestSellers, localProducts]);

  const limitedEditionData = useMemo(() => {
    if (limited?.products?.length) return limited;
    const lep = localProducts.filter(p => p.section === "limited_edition" && p.inStock);
    if (!lep.length) return null;
    const expiry = lep[0]?.limitedEditionExpiry || new Date(Date.now() + 7 * 24 * 3600000).toISOString();
    return { products: lep, saleEndsAt: expiry };
  }, [limited, localProducts]);

  const isLoading = apiLoading && !localProducts.length;

  const recentProducts = useMemo(() => {
    if (recentIds.length === 0) return [];
    const allP = allProducts?.products?.length ? allProducts.products : localProducts;
    return recentIds
      .map(id => allP.find((p: any) => p.id === id))
      .filter(Boolean)
      .slice(0, 4) as any[];
  }, [allProducts?.products, recentIds, localProducts]);

  return (
    <div className="bg-white min-h-screen text-black">
      {/* Hero — full screen, dramatic with image */}
      <section className="relative h-screen min-h-[600px] flex items-end justify-start overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Hero" className="w-full h-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
        </div>
        <div className="relative z-10 px-6 md:px-16 pb-16 md:pb-24 w-full max-w-7xl mx-auto">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-white/60 uppercase tracking-[0.3em] text-xs md:text-sm font-bold mb-4"
          >
            New Season 2025
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25 }}
            className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black uppercase tracking-[0.1em] mb-6 md:mb-8 text-white leading-none"
          >
            ONYX
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="flex gap-3 flex-wrap"
          >
            <Link href="/shop">
              <button className="bg-white text-black font-black uppercase tracking-[0.2em] px-8 py-4 text-xs md:text-sm hover:bg-gray-100 active:bg-gray-200 transition-colors">
                تسوق الآن
              </button>
            </Link>
            <Link href="/shop?section=new_collection">
              <button className="border-2 border-white text-white font-black uppercase tracking-[0.2em] px-8 py-4 text-xs md:text-sm hover:bg-white/10 transition-colors">
                الكولكشن الجديد
              </button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* New Collection */}
      <section className="py-16 md:py-24 px-4 md:px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8 md:mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-neutral-400 font-bold mb-2">Latest Arrivals</p>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-black">{h.newCollection}</h2>
          </div>
          <Link href="/shop?section=new_collection" className="text-xs uppercase tracking-widest text-neutral-400 border-b border-neutral-300 pb-0.5 hover:text-black hover:border-black transition-colors hidden sm:block font-bold">
            {h.viewAll} →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="aspect-[3/4] bg-gray-100 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {newCollectionProducts.slice(0, 4).map((product: any, idx: number) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="text-center mt-8 sm:hidden">
          <Link href="/shop?section=new_collection">
            <button className="border-2 border-black text-black font-black uppercase tracking-[0.2em] px-8 py-3 text-xs hover:bg-black hover:text-white transition-colors">
              {h.viewAll}
            </button>
          </Link>
        </div>
      </section>

      {/* Limited Edition Banner */}
      {limitedEditionData && limitedEditionData.products.length > 0 && (
        <section className="py-16 md:py-24 border-y border-black/8 bg-black relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16">
              <div className="text-center lg:text-start">
                <div className="text-xs uppercase tracking-[0.3em] text-white/40 font-bold mb-3">{h.exclusiveDrop}</div>
                <h2 className="text-4xl md:text-6xl font-black uppercase tracking-widest mb-4 text-white">{h.limitedEdition}</h2>
                <p className="text-white/50 max-w-md mx-auto lg:mx-0 mb-8 text-sm leading-relaxed">{h.limitedDesc}</p>
                <Countdown targetDate={limitedEditionData.saleEndsAt} labels={h.countdown} />
              </div>
              <div className="w-full lg:w-auto grid grid-cols-2 gap-4 lg:gap-6 lg:min-w-[420px]">
                {limitedEditionData.products.slice(0, 2).map((p: any) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section className="py-16 md:py-24 px-4 md:px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8 md:mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-neutral-400 font-bold mb-2">Top Picks</p>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-black">{h.bestSellers}</h2>
          </div>
          <Link href="/shop?section=best_sellers" className="text-xs uppercase tracking-widest text-neutral-400 border-b border-neutral-300 pb-0.5 hover:text-black hover:border-black transition-colors hidden sm:block font-bold">
            {h.shopClassics} →
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6">
            {[1, 2, 3].map(i => <div key={i} className="aspect-[3/4] bg-gray-100 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6">
            {bestSellersProducts.slice(0, 3).map((product: any, idx: number) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Brand Promise Strip */}
      <section className="border-y border-black/8 py-8 overflow-x-auto">
        <div className="flex items-center justify-around min-w-max px-8 gap-12 md:gap-0 md:min-w-0 max-w-4xl mx-auto">
          {[
            { icon: "🚚", text: "توصيل سريع" },
            { icon: "✅", text: "جودة مضمونة" },
            { icon: "↩️", text: "إرجاع سهل" },
            { icon: "💬", text: "دعم فوري" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-center whitespace-nowrap">
              <span className="text-lg">{item.icon}</span>
              <span className="text-xs font-black uppercase tracking-widest text-black">{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="py-12 md:py-16 px-4 md:px-6 max-w-7xl mx-auto">
          <h2 className="text-xl md:text-2xl font-black uppercase tracking-widest text-black mb-6 md:mb-8">{h.recentlyViewed}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {recentProducts.map((product: any, idx: number) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      <SocialProof />
    </div>
  );
}

function Countdown({ targetDate, labels }: { targetDate: string; labels: { days: string; hours: string; minutes: string; seconds: string } }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff > 0) {
        setTimeLeft({
          days: Math.floor(diff / 86400000),
          hours: Math.floor((diff / 3600000) % 24),
          minutes: Math.floor((diff / 60000) % 60),
          seconds: Math.floor((diff / 1000) % 60),
        });
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="flex gap-4 md:gap-8 justify-center lg:justify-start">
      {(["days", "hours", "minutes", "seconds"] as const).map(unit => (
        <div key={unit} className="text-center">
          <div className="text-4xl md:text-5xl font-black font-mono tracking-tighter text-white">
            {timeLeft[unit].toString().padStart(2, "0")}
          </div>
          <div className="text-[10px] uppercase tracking-widest text-white/40 mt-1">{labels[unit]}</div>
        </div>
      ))}
    </div>
  );
}
