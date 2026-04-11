import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ShadowCreature() {
  const [name, setName] = useState<string | null>(null);
  const [orders, setOrders] = useState(0);
  const [girlMode, setGirlMode] = useState(false);
  const [state, setState] = useState<"idle" | "curious" | "sad" | "happy" | "euphoric">("curious");
  const [showNameModal, setShowNameModal] = useState(false);
  const [inputName, setInputName] = useState("");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const lastInteractionTime = useRef(Date.now());
  const initialLoadTime = useRef(Date.now());
  const hasAddedToCart = useRef(false);

  useEffect(() => {
    const savedName = localStorage.getItem("onyx_creature_name");
    const savedOrders = localStorage.getItem("onyx_orders");
    const savedGirlMode = localStorage.getItem("onyx_creature_girl_mode");

    if (savedName) setName(savedName);
    else setShowNameModal(true);

    if (savedOrders) setOrders(parseInt(savedOrders, 10));
    if (savedGirlMode === "true") setGirlMode(true);

    const handleStorageChange = () => {
      const newOrders = localStorage.getItem("onyx_orders");
      if (newOrders) {
        const parsed = parseInt(newOrders, 10);
        if (parsed > orders) {
          setOrders(parsed);
          setState("happy");
          hasAddedToCart.current = true;
          setTimeout(() => setState("euphoric"), 3000);
          setTimeout(() => setState("curious"), 8000);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    // Custom event for same-window updates
    window.addEventListener("onyx_order_placed", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("onyx_order_placed", handleStorageChange);
    };
  }, [orders]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 20 - 10,
        y: (e.clientY / window.innerHeight) * 20 - 10,
      });
      lastInteractionTime.current = Date.now();
      if (state === "idle" || state === "sad") {
        setState("curious");
      }
    };

    const handleInteraction = () => {
      lastInteractionTime.current = Date.now();
      if (state === "idle" || state === "sad") {
        setState("curious");
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleInteraction);
    window.addEventListener("keydown", handleInteraction);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };
  }, [state]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const timeSinceInteraction = now - lastInteractionTime.current;
      const timeSinceLoad = now - initialLoadTime.current;

      if (state !== "happy" && state !== "euphoric") {
        if (timeSinceInteraction > 30000 && state !== "idle") {
          setState("idle");
        } else if (timeSinceLoad > 60000 && !hasAddedToCart.current && state !== "sad" && timeSinceInteraction < 30000) {
          setState("sad");
        }
      }
    }, 1000);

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

  const creatureVariants = {
    idle: { scale: 0.95, y: 10, transition: { duration: 2, repeat: Infinity, repeatType: "reverse" as const } },
    curious: { scale: 1, y: 0, x: mousePos.x, transition: { duration: 0.5 } },
    sad: { scale: 0.9, y: 5, transition: { duration: 1 } },
    happy: { scale: 1.1, rotate: [0, -10, 10, -10, 10, 0], transition: { duration: 0.5 } },
    euphoric: { scale: 1.2, y: -20, transition: { duration: 1, repeat: Infinity, repeatType: "reverse" as const } },
  };

  const eyeVariants = {
    idle: { scaleY: 0.2 },
    curious: { scaleY: 1, x: mousePos.x * 0.5, y: mousePos.y * 0.5 },
    sad: { scaleY: 0.8, rotate: -15 },
    happy: { scaleY: 1.2, scaleX: 1.2 },
    euphoric: { scaleY: 0.1 }, // Happy squint
  };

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
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
            />
          </div>
          <DialogFooter>
            <Button onClick={saveName} className="bg-white text-black hover:bg-gray-200">
              Awaken
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center pointer-events-none">
        <AnimatePresence>
          {state === "sad" && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-white text-black text-sm px-3 py-2 rounded-lg mb-2 relative font-bold"
            >
              مش هتشتري؟ 😔
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-solid border-t-white border-t-8 border-x-transparent border-x-8 border-b-0"></div>
            </motion.div>
          )}
          {state === "euphoric" && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-white text-black text-sm px-3 py-2 rounded-lg mb-2 relative font-bold"
            >
              يلا باي! 🖤
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-solid border-t-white border-t-8 border-x-transparent border-x-8 border-b-0"></div>
            </motion.div>
          )}
        </AnimatePresence>

        <button 
          onClick={toggleGirlMode} 
          className="absolute -top-4 -right-4 p-1 rounded-full bg-black/50 hover:bg-black/80 pointer-events-auto transition-colors"
        >
          <Heart size={14} className={girlMode ? "text-pink-500 fill-pink-500" : "text-gray-500"} />
        </button>

        <motion.div
          variants={creatureVariants}
          animate={state}
          className="relative w-20 h-20 flex items-center justify-center filter drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
        >
          {/* Base Blob */}
          <div className="absolute inset-0 bg-black rounded-full shadow-[inset_-5px_-5px_20px_rgba(255,255,255,0.1)]"></div>
          
          {/* Level 2 Horns */}
          {level >= 2 && (
            <>
              <div className="absolute -top-2 left-2 w-3 h-4 bg-black rounded-t-full rotate-[-30deg]"></div>
              <div className="absolute -top-2 right-2 w-3 h-4 bg-black rounded-t-full rotate-[30deg]"></div>
            </>
          )}

          {/* Level 3 Wings */}
          {level >= 3 && (
            <>
              <div className="absolute top-6 -left-4 w-6 h-3 bg-black rounded-l-full rotate-[-20deg]"></div>
              <div className="absolute top-6 -right-4 w-6 h-3 bg-black rounded-r-full rotate-[20deg]"></div>
            </>
          )}

          {/* Level 4 Crown */}
          {level >= 4 && (
            <div className="absolute -top-6 text-white text-xl">👑</div>
          )}

          {/* Eyes */}
          <div className="absolute flex space-x-3 top-1/3">
            <motion.div 
              variants={eyeVariants} 
              animate={state} 
              className={`w-3 h-3 rounded-full ${girlMode ? "bg-pink-300" : "bg-white"} ${girlMode && state === "curious" ? "shadow-[0_0_8px_#fbcfe8]" : "shadow-[0_0_8px_#ffffff]"}`}
            />
            <motion.div 
              variants={eyeVariants} 
              animate={state} 
              className={`w-3 h-3 rounded-full ${girlMode ? "bg-pink-300" : "bg-white"} ${girlMode && state === "curious" ? "shadow-[0_0_8px_#fbcfe8]" : "shadow-[0_0_8px_#ffffff]"}`}
            />
          </div>

          {/* Blush for girl mode */}
          {girlMode && (
            <div className="absolute flex space-x-6 top-1/2">
              <div className="w-2 h-1 bg-pink-500/50 rounded-full blur-[1px]"></div>
              <div className="w-2 h-1 bg-pink-500/50 rounded-full blur-[1px]"></div>
            </div>
          )}

          {/* Particles */}
          <AnimatePresence>
            {(state === "happy" || state === "euphoric") && (
              <>
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
                    animate={{
                      opacity: 0,
                      scale: Math.random() * 1.5 + 0.5,
                      x: (Math.random() - 0.5) * 60,
                      y: (Math.random() - 0.5) * 60 - 20,
                    }}
                    transition={{ duration: 1, repeat: Infinity, delay: Math.random() }}
                    className="absolute"
                  >
                    {girlMode ? (
                      <Heart size={10} className="text-pink-400 fill-pink-400" />
                    ) : (
                      <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_5px_white]"></div>
                    )}
                  </motion.div>
                ))}
              </>
            )}
            {state === "sad" && (
              <motion.div
                initial={{ opacity: 1, y: 0 }}
                animate={{ opacity: 0, y: 20 }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute top-1/2 right-1/4 w-1.5 h-2 bg-blue-300 rounded-b-full rounded-t-[50%] opacity-70"
              />
            )}
          </AnimatePresence>
        </motion.div>
        
        {name && (
          <div className="mt-2 text-xs font-mono tracking-widest opacity-50 bg-black/50 px-2 py-0.5 rounded">
            {name.toUpperCase()} (LVL {level})
          </div>
        )}
      </div>
    </>
  );
}
