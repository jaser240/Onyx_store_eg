import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

const SIZE_DATA = [
  { size: "XS", chest: "84-88", waist: "68-72", hip: "90-94", height: "155-160" },
  { size: "S",  chest: "88-92", waist: "72-76", hip: "94-98", height: "160-165" },
  { size: "M",  chest: "92-96", waist: "76-80", hip: "98-102", height: "165-170" },
  { size: "L",  chest: "96-100", waist: "80-84", hip: "102-106", height: "170-175" },
  { size: "XL", chest: "100-104", waist: "84-88", hip: "106-110", height: "175-180" },
  { size: "XXL", chest: "104-110", waist: "88-94", hip: "110-116", height: "180-185" },
];

interface SizeGuideProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuide({ open, onClose }: SizeGuideProps) {
  const { t } = useLanguage();
  const sg = t.sizeGuide;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[80]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          >
            <div className="bg-zinc-950 border border-zinc-800 w-full max-w-xl max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 sticky top-0 bg-zinc-950">
                <div>
                  <h3 className="text-white font-black uppercase tracking-widest text-lg">{sg.title}</h3>
                  <p className="text-zinc-500 text-xs mt-0.5 uppercase tracking-wider">{sg.subtitle}</p>
                </div>
                <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800">
                        {[sg.size, sg.chest, sg.waist, sg.hip, sg.height].map(h => (
                          <th key={h} className="text-left py-3 px-3 text-zinc-400 font-bold uppercase tracking-widest text-xs">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_DATA.map((row, i) => (
                        <tr
                          key={row.size}
                          className={`border-b border-zinc-800/50 transition-colors hover:bg-zinc-900 ${row.size === "M" ? "bg-zinc-900" : ""}`}
                        >
                          <td className="py-3 px-3">
                            <span className={`font-black text-sm uppercase ${row.size === "M" ? "text-white" : "text-zinc-300"}`}>
                              {row.size}
                              {row.size === "M" && <span className="ms-2 text-[10px] text-zinc-500 font-normal">(default)</span>}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-zinc-400">{row.chest}</td>
                          <td className="py-3 px-3 text-zinc-400">{row.waist}</td>
                          <td className="py-3 px-3 text-zinc-400">{row.hip}</td>
                          <td className="py-3 px-3 text-zinc-400">{row.height}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 p-4 border border-zinc-800 bg-zinc-900/50">
                  <p className="text-zinc-400 text-xs leading-relaxed">{sg.note}</p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  {[
                    { icon: "📦", text: t.product.fastDelivery },
                    { icon: "🔄", text: t.product.freeReturn },
                    { icon: "⭐", text: t.product.guarantee },
                  ].map(({ icon, text }) => (
                    <div key={text} className="border border-zinc-800 p-3 text-zinc-400 text-xs">
                      <div className="text-xl mb-1">{icon}</div>
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
