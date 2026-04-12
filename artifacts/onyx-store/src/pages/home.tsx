import { useGetFeaturedProducts, useGetLimitedEditionCountdown, useListProducts } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { SocialProof } from "@/components/SocialProof";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import heroImg from "@/assets/images/hero.png";

export default function Home() {
  const { data: featured, isLoading } = useGetFeaturedProducts();
  const { data: limited } = useGetLimitedEditionCountdown();
  const { data: allProducts } = useListProducts({});
  const { t } = useLanguage();
  const h = t.home;

  const { ids: recentIds } = useRecentlyViewed();

  const recentProducts = useMemo(() => {
    if (!allProducts?.products || recentIds.length === 0) return [];
    return recentIds
      .map(id => allProducts.products.find(p => p.id === id))
      .filter(Boolean)
      .slice(0, 4) as typeof allProducts.products;
  }, [allProducts?.products, recentIds]);

  return (
    <div className="bg-onyx-bg min-h-screen text-onyx-text">
      {/* Hero */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Hero" className="w-full h-full object-cover object-center opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
        </div>
        <div className="relative z-10 text-center flex flex-col items-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="text-6xl md:text-9xl font-black uppercase tracking-[0.2em] mb-8 text-white"
          >
            {h.headline}
          </motion.h1>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.8 }}>
            <Link href="/shop" className="border-2 border-white text-white px-12 py-4 text-sm font-black uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all duration-300">
              {h.cta}
            </Link>
          </motion.div>
        </div>
      </section>

      {/* New Collection */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-widest">{h.newCollection}</h2>
          <Link href="/shop?section=new_collection" className="text-xs uppercase tracking-widest text-onyx-muted border-b border-onyx-border pb-1 hover:text-onyx-text transition-colors hidden md:block">{h.viewAll}</Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => <div key={i} className="aspect-[3/4] bg-zinc-900 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured?.newCollection.slice(0, 4).map((product, idx) => (
              <motion.div key={product.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: idx * 0.1 }}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Limited Edition */}
      {limited?.products && limited.products.length > 0 && (
        <section className="py-24 border-y border-onyx-border bg-onyx-surface relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 relative z-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-12">
              <div className="flex-1 text-center md:text-start">
                <div className="text-xs uppercase tracking-widest text-onyx-muted mb-3">{h.exclusiveDrop}</div>
                <h2 className="text-4xl md:text-6xl font-black uppercase tracking-widest mb-4">{h.limitedEdition}</h2>
                <p className="text-onyx-muted max-w-md mx-auto md:mx-0 mb-8 text-sm">{h.limitedDesc}</p>
                <Countdown targetDate={limited.saleEndsAt} labels={h.countdown} />
              </div>
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-6">
                {limited.products.slice(0, 2).map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-widest">{h.bestSellers}</h2>
          <Link href="/shop?section=best_sellers" className="text-xs uppercase tracking-widest text-onyx-muted border-b border-onyx-border pb-1 hover:text-onyx-text transition-colors hidden md:block">{h.shopClassics}</Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1,2,3].map(i => <div key={i} className="aspect-[3/4] bg-zinc-900 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured?.bestSellers.slice(0, 3).map((product, idx) => (
              <motion.div key={product.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: idx * 0.1 }}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="py-16 px-6 max-w-7xl mx-auto border-t border-onyx-border">
          <div className="flex justify-between items-end mb-10">
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-widest">{h.recentlyViewed}</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recentProducts.map((product, idx) => (
              <motion.div key={product.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.07 }}>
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
    <div className="flex gap-4 md:gap-8 justify-center md:justify-start">
      {(["days","hours","minutes","seconds"] as const).map(unit => (
        <div key={unit} className="text-center">
          <div className="text-4xl md:text-6xl font-black font-mono tracking-tighter text-onyx-text">
            {timeLeft[unit].toString().padStart(2, "0")}
          </div>
          <div className="text-xs uppercase tracking-widest text-onyx-muted mt-2">{labels[unit]}</div>
        </div>
      ))}
    </div>
  );
}
