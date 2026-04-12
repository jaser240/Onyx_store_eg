import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

export function SocialProof() {
  const { t } = useLanguage();
  const { stats, reviews, sectionTitle, sectionSub } = t.social;

  return (
    <section className="py-24 bg-onyx-surface border-t border-onyx-border">
      <div className="max-w-7xl mx-auto px-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20">
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="text-4xl md:text-5xl font-black text-onyx-text mb-2">{stat.value}</div>
              <div className="text-xs uppercase tracking-widest text-onyx-muted">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-widest text-onyx-text mb-3">
            {sectionTitle}
          </h2>
          <p className="text-onyx-muted text-sm uppercase tracking-wider">{sectionSub}</p>
        </motion.div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((review, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-onyx-border p-6 bg-onyx-bg hover:border-onyx-text/30 transition-colors"
            >
              <div className="flex items-center gap-1 mb-4">
                {[...Array(review.stars)].map((_, j) => (
                  <Star key={j} size={12} className="fill-onyx-text text-onyx-text" />
                ))}
              </div>
              <p className="text-onyx-text font-medium leading-relaxed mb-4 text-sm">
                "{review.text}"
              </p>
              <div className="flex justify-between items-center">
                <span className="text-onyx-text font-bold text-xs uppercase tracking-wider">{review.name}</span>
                <span className="text-onyx-muted text-xs">{review.time}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
