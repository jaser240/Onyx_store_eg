import { useGetFeaturedProducts, useGetLimitedEditionCountdown } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { SocialProof } from "@/components/SocialProof";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import heroImg from "@/assets/images/hero.png";

export default function Home() {
  const { data: featured, isLoading: isFeaturedLoading } = useGetFeaturedProducts();
  const { data: limited } = useGetLimitedEditionCountdown();

  return (
    <div className="bg-onyx-bg min-h-screen text-onyx-text">
      {/* Hero Section */}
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
            Own The Dark
          </motion.h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
          >
            <Link
              href="/shop"
              className="border-2 border-white text-white px-12 py-4 text-sm font-black uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all duration-300"
            >
              Shop Now
            </Link>
          </motion.div>
        </div>
      </section>

      {/* New Collection */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-widest">New Collection</h2>
          <Link href="/shop?section=new_collection" className="text-xs uppercase tracking-widest text-onyx-muted border-b border-onyx-border pb-1 hover:text-onyx-text hover:border-onyx-text transition-colors hidden md:block">View All</Link>
        </div>
        {isFeaturedLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="aspect-[3/4] bg-zinc-900 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured?.newCollection.slice(0, 4).map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Limited Edition Countdown */}
      {limited?.products && limited.products.length > 0 && (
        <section className="py-24 border-y border-onyx-border bg-onyx-surface relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 relative z-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-12">
              <div className="flex-1 text-center md:text-left">
                <div className="text-xs uppercase tracking-widest text-onyx-muted mb-3">Exclusive Drop</div>
                <h2 className="text-4xl md:text-6xl font-black uppercase tracking-widest mb-4">Limited Edition</h2>
                <p className="text-onyx-muted max-w-md mx-auto md:mx-0 mb-8 text-sm">Exclusive drops. Once they're gone, they're gone forever.</p>
                <Countdown targetDate={limited.saleEndsAt} />
              </div>
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-6">
                {limited.products.slice(0, 2).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-widest">Best Sellers</h2>
          <Link href="/shop?section=best_sellers" className="text-xs uppercase tracking-widest text-onyx-muted border-b border-onyx-border pb-1 hover:text-onyx-text hover:border-onyx-text transition-colors hidden md:block">Shop Classics</Link>
        </div>
        {isFeaturedLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="aspect-[3/4] bg-zinc-900 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured?.bestSellers.slice(0, 3).map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Social Proof */}
      <SocialProof />
    </div>
  );
}

function Countdown({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const difference = new Date(targetDate).getTime() - new Date().getTime();
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60)
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="flex gap-4 md:gap-8 justify-center md:justify-start">
      {Object.entries(timeLeft).map(([unit, value]) => (
        <div key={unit} className="text-center">
          <div className="text-4xl md:text-6xl font-black font-mono tracking-tighter text-onyx-text">
            {value.toString().padStart(2, "0")}
          </div>
          <div className="text-xs uppercase tracking-widest text-onyx-muted mt-2">{unit}</div>
        </div>
      ))}
    </div>
  );
}
