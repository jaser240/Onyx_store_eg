import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type CreatureState = "idle" | "curious" | "sad" | "happy" | "euphoric";

export function ShadowCreature() {
  const [name, setName] = useState<string | null>(null);
  const [orders, setOrders] = useState(0);
  const [girlMode, setGirlMode] = useState(false);
  const [state, setState] = useState<CreatureState>("curious");
  const [showNameModal, setShowNameModal] = useState(false);
  const [inputName, setInputName] = useState("");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);

  const lastInteractionTime = useRef(Date.now());
  const initialLoadTime = useRef(Date.now());
  const hasOrdered = useRef(false);

  useEffect(() => {
    const savedName = localStorage.getItem("onyx_creature_name");
    const savedOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    const savedGirlMode = localStorage.getItem("onyx_creature_girl_mode");

    if (savedName) setName(savedName);
    else setShowNameModal(true);

    setOrders(savedOrders);
    if (savedOrders > 0) hasOrdered.current = true;
    if (savedGirlMode === "true") setGirlMode(true);
  }, []);

  useEffect(() => {
    const handleOrder = () => {
      const newOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
      setOrders(newOrders);
      hasOrdered.current = true;
      setState("happy");
      setSpeechBubble("يلا باي! 🖤");
      setTimeout(() => setState("euphoric"), 2000);
      setTimeout(() => {
        setState("curious");
        setSpeechBubble(null);
      }, 7000);
    };

    const handleCartAdd = () => {
      setState("happy");
      setSpeechBubble("تمام يسطا! 🔥");
      setTimeout(() => {
        setState("curious");
        setSpeechBubble(null);
      }, 3000);
    };

    window.addEventListener("storage", handleOrder);
    window.addEventListener("onyx_order_placed", handleOrder);
    window.addEventListener("onyx_cart_add", handleCartAdd);

    return () => {
      window.removeEventListener("storage", handleOrder);
      window.removeEventListener("onyx_order_placed", handleOrder);
      window.removeEventListener("onyx_cart_add", handleCartAdd);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 24 - 12,
        y: (e.clientY / window.innerHeight) * 24 - 12,
      });
      lastInteractionTime.current = Date.now();
      if (state === "idle" || state === "sad") setState("curious");
    };

    const handleInteraction = () => {
      lastInteractionTime.current = Date.now();
      if (state === "idle" || state === "sad") setState("curious");
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleInteraction);
    window.addEventListener("keydown", handleInteraction);
    window.addEventListener("scroll", handleInteraction);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction);
    };
  }, [state]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (state === "happy" || state === "euphoric") return;
      const now = Date.now();
      const timeSinceInteraction = now - lastInteractionTime.current;
      const timeSinceLoad = now - initialLoadTime.current;

      if (timeSinceInteraction > 35000 && state !== "idle") {
        setState("idle");
        setSpeechBubble(null);
      } else if (timeSinceLoad > 70000 && !hasOrdered.current && state !== "sad" && timeSinceInteraction < 35000) {
        setState("sad");
        setSpeechBubble("مش هتشتري؟ 😔");
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [state]);

  const saveName = () => {
    if (inputName.trim()) {
      localStorage.setItem("onyx_creature_name", inputName.trim());
      setName(inputName.trim());
      setShowNameModal(false);
    }
  };

  const toggleGirlMode = () => {
    const newMode = !girlMode;
    setGirlMode(newMode);
    localStorage.setItem("onyx_creature_girl_mode", newMode.toString());
  };

  const level = orders === 0 ? 1 : orders <= 3 ? 2 : orders <= 7 ? 3 : 4;
  const size = 64 + level * 12;

  const eyeColor = girlMode ? "#f9a8d4" : "white";
  const eyeGlow = girlMode ? "#fbcfe8" : "#ffffff";

  if (!name && !showNameModal) return null;

  return (
    <>
      <Dialog open={showNameModal} onOpenChange={setShowNameModal}>
        <DialogContent className="sm:max-w-[425px] bg-black border border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Welcome to ONYX</DialogTitle>
            <DialogDescription className="text-gray-400">
              The darkness awaits. Give your shadow companion a name.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input
              id="name"
              placeholder="Enter name..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              className="bg-black border-white/20 text-white"
              onKeyDown={(e) => e.key === "Enter" && saveName()}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button onClick={saveName} className="bg-white text-black hover:bg-gray-200 font-black">
              Awaken
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center pointer-events-none select-none">
        {/* Speech Bubble */}
        <AnimatePresence>
          {speechBubble && (
            <motion.div
              key={speechBubble}
              initial={{ opacity: 0, y: 8, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-white text-black text-sm px-3 py-2 rounded-lg mb-3 relative font-bold whitespace-nowrap"
            >
              {speechBubble}
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-solid border-t-white border-t-8 border-x-transparent border-x-8 border-b-0" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Creature body */}
        <motion.div
          animate={{
            scale: state === "happy" ? 1.15 : state === "euphoric" ? 1.25 : state === "idle" ? 0.92 : state === "sad" ? 0.88 : 1,
            y: state === "euphoric" ? -12 : state === "idle" ? 8 : 0,
            x: state === "curious" ? mousePos.x * 0.5 : 0,
            rotate: state === "happy" ? [0, -8, 8, -8, 0] : 0,
          }}
          transition={{
            scale: { duration: 0.4 },
            y: state === "idle" || state === "euphoric" ? { duration: 1.5, repeat: Infinity, repeatType: "reverse" } : { duration: 0.4 },
            x: { duration: 0.3 },
          }}
          style={{ width: size, height: size }}
          className="relative flex items-center justify-center filter drop-shadow-[0_0_12px_rgba(255,255,255,0.15)]"
        >
          {/* Base Shadow Body */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-zinc-800 to-black shadow-[inset_-4px_-4px_12px_rgba(255,255,255,0.08)]" />

          {/* Level 2: Horns */}
          {level >= 2 && (
            <>
              <div className="absolute -top-3 left-3 w-3 h-5 bg-zinc-900 rounded-t-full rotate-[-25deg] border border-white/10" />
              <div className="absolute -top-3 right-3 w-3 h-5 bg-zinc-900 rounded-t-full rotate-[25deg] border border-white/10" />
            </>
          )}

          {/* Level 3: Wings */}
          {level >= 3 && (
            <>
              <div className="absolute top-1/2 -left-5 w-7 h-4 bg-zinc-900 rounded-l-full -translate-y-1/2 rotate-[-15deg] border border-white/10" />
              <div className="absolute top-1/2 -right-5 w-7 h-4 bg-zinc-900 rounded-r-full -translate-y-1/2 rotate-[15deg] border border-white/10" />
            </>
          )}

          {/* Level 4: Crown */}
          {level >= 4 && (
            <div className="absolute -top-7 text-lg">👑</div>
          )}

          {/* Eyes */}
          <div className="absolute flex space-x-3" style={{ top: "35%" }}>
            <motion.div
              animate={{
                scaleY: state === "idle" ? 0.15 : state === "euphoric" ? 0.1 : state === "happy" ? 1.3 : state === "sad" ? 0.7 : 1,
                scaleX: state === "happy" || state === "euphoric" ? 1.2 : 1,
                x: state === "curious" ? mousePos.x * 0.3 : 0,
                y: state === "curious" ? mousePos.y * 0.3 : 0,
              }}
              transition={{ duration: 0.3 }}
              style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: eyeColor, boxShadow: `0 0 8px ${eyeGlow}` }}
            />
            <motion.div
              animate={{
                scaleY: state === "idle" ? 0.15 : state === "euphoric" ? 0.1 : state === "happy" ? 1.3 : state === "sad" ? 0.7 : 1,
                scaleX: state === "happy" || state === "euphoric" ? 1.2 : 1,
                x: state === "curious" ? mousePos.x * 0.3 : 0,
                y: state === "curious" ? mousePos.y * 0.3 : 0,
              }}
              transition={{ duration: 0.3 }}
              style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: eyeColor, boxShadow: `0 0 8px ${eyeGlow}` }}
            />
          </div>

          {/* Sad tear */}
          <AnimatePresence>
            {state === "sad" && (
              <motion.div
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: [0.8, 0], y: 16 }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                className="absolute"
                style={{ top: "45%", right: "30%", width: 5, height: 7, background: "#93c5fd", borderRadius: "0 0 50% 50%", borderTopLeftRadius: "50%" }}
              />
            )}
          </AnimatePresence>

          {/* Girl mode blush */}
          {girlMode && (
            <div className="absolute flex space-x-4" style={{ top: "52%" }}>
              <div className="w-3 h-1.5 bg-pink-400/60 rounded-full blur-[2px]" />
              <div className="w-3 h-1.5 bg-pink-400/60 rounded-full blur-[2px]" />
            </div>
          )}

          {/* Happy/Euphoric Particles */}
          <AnimatePresence>
            {(state === "happy" || state === "euphoric") && (
              <>
                {[...Array(6)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 1, scale: 0.5, x: 0, y: 0 }}
                    animate={{
                      opacity: 0,
                      scale: 1.2,
                      x: (Math.random() - 0.5) * 70,
                      y: (Math.random() - 0.5) * 70 - 15,
                    }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                    className="absolute"
                  >
                    {girlMode ? (
                      <Heart size={10} className="text-pink-400 fill-pink-400" />
                    ) : (
                      <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_6px_white]" />
                    )}
                  </motion.div>
                ))}
              </>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Name + Level */}
        {name && (
          <div className="mt-2 text-[10px] font-mono tracking-widest text-white/40 bg-black/50 px-2 py-0.5 rounded pointer-events-none">
            {name.toUpperCase()} · LVL {level}
          </div>
        )}

        {/* Girl Mode Toggle */}
        <button
          onClick={toggleGirlMode}
          className="mt-1 p-1 rounded-full bg-black/60 hover:bg-black/90 pointer-events-auto transition-colors"
        >
          <Heart size={12} className={girlMode ? "text-pink-500 fill-pink-500" : "text-gray-500"} />
        </button>
      </div>
    </>
  );
}
