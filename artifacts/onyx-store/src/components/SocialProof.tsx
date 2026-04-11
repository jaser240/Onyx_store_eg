import { motion } from "framer-motion";
import { Star } from "lucide-react";

const reviews = [
  { name: "Ahmed M.", text: "الخامة جامدة جدًا 🔥 أحسن من نايكي بكتير", stars: 5, time: "منذ يومين" },
  { name: "Karim S.", text: "التوصيل سريع وجه في يومين بالظبط", stars: 5, time: "منذ أسبوع" },
  { name: "Omar F.", text: "أفضل براند اشتريته في حياتي. العبايا سود واحترافي", stars: 5, time: "منذ أسبوعين" },
  { name: "Sara T.", text: "الهودي تقيل جداً وعملي الكحل بتاعه أحلى من اللي شايفاه في الصور", stars: 5, time: "منذ 3 أسابيع" },
  { name: "Youssef A.", text: "لبست ONYX من 6 شهور والملابس لسه زي الجديدة", stars: 5, time: "منذ شهر" },
  { name: "Nour H.", text: "اشتريت جاكيت Limited Edition وكل الناس سألت عليه!", stars: 5, time: "منذ شهر" },
];

const stats = [
  { value: "+1,200", label: "عميل راضي" },
  { value: "78%", label: "معدل الشراء المتكرر" },
  { value: "+500", label: "منتج مُسلَّم" },
  { value: "4.9★", label: "متوسط التقييم" },
];

export function SocialProof() {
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
            ماذا يقول العملاء
          </h2>
          <p className="text-onyx-muted text-sm uppercase tracking-wider">تجارب حقيقية من عملاء ONYX</p>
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
              className="border border-onyx-border p-6 bg-onyx-bg hover:border-onyx-text/30 transition-colors group"
            >
              <div className="flex items-center gap-1 mb-4">
                {[...Array(review.stars)].map((_, j) => (
                  <Star key={j} size={12} className="fill-white text-white" />
                ))}
              </div>
              <p className="text-onyx-text font-medium leading-relaxed mb-4 text-sm" dir="rtl">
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
