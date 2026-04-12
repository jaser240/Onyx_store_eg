import { useEffect, useState, useRef, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";

type CreatureState = "idle" | "curious" | "sad" | "happy" | "euphoric" | "jumping" | "landing" | "falling" | "dizzy" | "dragging";

const CREATURE_SIZE = 72;
const SNAP_DISTANCE = 130;

export function ShadowCreature() {
  const { t } = useLanguage();
  const [name, setName] = useState<string | null>(null);
  const [orders, setOrders] = useState(0);
  const [girlMode, setGirlMode] = useState(false);
  const [state, setState] = useState<CreatureState>("curious");
  const [showNameModal, setShowNameModal] = useState(false);
  const [inputName, setInputName] = useState("");
  const [mouseEye, setMouseEye] = useState({ x: 0, y: 0 });
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const lastScrollY = useRef(0);
  const platformJumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastInteractionRef = useRef(Date.now());
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<CreatureState>("curious");
  const isDraggingRef = useRef(false);

  stateRef.current = state;
  isDraggingRef.current = isDragging;

  // Init position on client
  useEffect(() => {
    setPos({ x: window.innerWidth - 120, y: window.innerHeight - 200 });

    const savedName = localStorage.getItem("onyx_creature_name");
    const savedOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    const savedGirlMode = localStorage.getItem("onyx_creature_girl_mode");

    if (savedName) setName(savedName);
    else setShowNameModal(true);

    setOrders(savedOrders);
    if (savedGirlMode === "true") setGirlMode(true);
  }, []);

  const showSpeech = useCallback((msg: string, duration = 3000) => {
    setSpeechBubble(msg);
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(() => setSpeechBubble(null), duration);
  }, []);

  // Order & cart events
  useEffect(() => {
    const handleOrder = () => {
      const n = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
      setOrders(n);
      setState("euphoric");
      showSpeech(t.creature.order, 5000);
      setTimeout(() => setState("curious"), 6000);
    };
    const handleCart = () => {
      setState("happy");
      showSpeech(t.creature.cartAdd, 2500);
      setTimeout(() => setState("curious"), 3000);
    };

    window.addEventListener("onyx_order_placed", handleOrder);
    window.addEventListener("onyx_cart_add", handleCart);
    return () => {
      window.removeEventListener("onyx_order_placed", handleOrder);
      window.removeEventListener("onyx_cart_add", handleCart);
    };
  }, [t, showSpeech]);

  // Mouse tracking for eye movement
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      lastInteractionRef.current = Date.now();
      if (stateRef.current === "idle" || stateRef.current === "sad") setState("curious");
      setMouseEye({
        x: (e.clientX / window.innerWidth) * 16 - 8,
        y: (e.clientY / window.innerHeight) * 16 - 8,
      });
    };
    const handleInteract = () => {
      lastInteractionRef.current = Date.now();
      if (stateRef.current === "idle" || stateRef.current === "sad") setState("curious");
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleInteract);
    window.addEventListener("keydown", handleInteract);
    window.addEventListener("touchstart", handleInteract, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleInteract);
      window.removeEventListener("keydown", handleInteract);
      window.removeEventListener("touchstart", handleInteract);
    };
  }, []);

  // Idle/sad mood detection
  useEffect(() => {
    idleTimerRef.current = setInterval(() => {
      const s = stateRef.current;
      if (s === "happy" || s === "euphoric" || s === "jumping" || s === "landing" || s === "falling" || s === "dizzy" || s === "dragging") return;
      const since = Date.now() - lastInteractionRef.current;
      if (since > 40000 && s !== "idle") {
        setState("idle");
      } else if (since > 70000 && s !== "sad") {
        setState("sad");
        showSpeech(t.creature.noOrder, 4000);
      }
    }, 3000);
    return () => { if (idleTimerRef.current) clearInterval(idleTimerRef.current); };
  }, [t, showSpeech]);

  // Snap to platform helper
  const snapToPlatform = useCallback((currentPos: { x: number; y: number }) => {
    const platforms = document.querySelectorAll<HTMLElement>("[data-platform='true']");
    let closest: { x: number; y: number } | null = null;
    let closestDist = SNAP_DISTANCE;

    platforms.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < -rect.height || rect.bottom > window.innerHeight + rect.height) return;

      const tx = rect.left + rect.width / 2 - CREATURE_SIZE / 2;
      const ty = rect.top - CREATURE_SIZE - 4;
      const dist = Math.hypot(currentPos.x - tx, currentPos.y - ty);

      if (dist < closestDist) {
        closestDist = dist;
        closest = { x: tx, y: ty };
      }
    });

    if (closest) {
      setPos(closest);
      setState("landing");
      setTimeout(() => setState("idle"), 450);
    }
  }, []);

  // Scroll → platform jumping
  useEffect(() => {
    const handleScroll = () => {
      if (isDraggingRef.current) return;
      const scrollingDown = window.scrollY > lastScrollY.current;
      lastScrollY.current = window.scrollY;

      if (platformJumpTimerRef.current) clearTimeout(platformJumpTimerRef.current);
      platformJumpTimerRef.current = setTimeout(() => {
        const platforms = document.querySelectorAll<HTMLElement>("[data-platform='true']");
        let bestRect: DOMRect | null = null;
        let bestScore = -Infinity;

        platforms.forEach(el => {
          const rect = el.getBoundingClientRect();
          const midY = rect.top + rect.height / 2;
          const distFromCenter = Math.abs(midY - window.innerHeight / 2);
          const score = rect.width * rect.height * 0.001 - distFromCenter;
          if (rect.top > -50 && rect.bottom < window.innerHeight + 50 && score > bestScore) {
            bestScore = score;
            bestRect = rect;
          }
        });

        if (!bestRect) return;
        const rect = bestRect as DOMRect;
        const tx = rect.left + rect.width / 2 - CREATURE_SIZE / 2;
        const ty = rect.top - CREATURE_SIZE - 4;

        if (scrollingDown) {
          setState("jumping");
          showSpeech(t.creature.jump, 1200);
          setTimeout(() => {
            setPos({ x: tx, y: ty });
            setState("landing");
            setTimeout(() => setState("idle"), 450);
          }, 250);
        } else {
          setState("falling");
          showSpeech(t.creature.fall, 1200);
          setTimeout(() => {
            setPos({ x: tx, y: ty });
            setState("dizzy");
            setTimeout(() => setState("idle"), 800);
          }, 180);
        }
      }, 120);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (platformJumpTimerRef.current) clearTimeout(platformJumpTimerRef.current);
    };
  }, [showSpeech, t]);

  // ── Drag handlers ──────────────────────────────────────────
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pos) return;
    e.preventDefault();
    setIsDragging(true);
    setState("dragging");
    dragOffsetRef.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    lastInteractionRef.current = Date.now();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !pos) return;
    const nx = Math.max(0, Math.min(window.innerWidth - CREATURE_SIZE, e.clientX - dragOffsetRef.current.x));
    const ny = Math.max(0, Math.min(window.innerHeight - CREATURE_SIZE, e.clientY - dragOffsetRef.current.y));
    setPos({ x: nx, y: ny });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pos) return;
    setIsDragging(false);
    setState("curious");
    snapToPlatform(pos);
  };

  const saveName = () => {
    if (inputName.trim()) {
      localStorage.setItem("onyx_creature_name", inputName.trim());
      setName(inputName.trim());
      setShowNameModal(false);
    }
  };

  const toggleGirlMode = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !girlMode;
    setGirlMode(next);
    localStorage.setItem("onyx_creature_girl_mode", next.toString());
  };

  const level = orders === 0 ? 1 : orders <= 3 ? 2 : orders <= 7 ? 3 : 4;
  const eyeColor = girlMode ? "#f9a8d4" : "white";

  // Eye scale per state
  const eyeScaleY =
    state === "idle" ? 0.12 :
    state === "dizzy" ? 0.2 :
    state === "euphoric" ? 0.08 :
    state === "happy" || state === "landing" ? 1.4 :
    state === "sad" ? 0.6 :
    state === "jumping" ? 1.8 :
    1;

  const eyeOffsetX = state === "curious" ? mouseEye.x * 0.3 : 0;
  const eyeOffsetY = state === "curious" ? mouseEye.y * 0.3 : 0;

  // Body scale/y per state
  const bodyScale =
    state === "euphoric" ? 1.3 :
    state === "happy" || state === "landing" ? 1.15 :
    state === "idle" ? 0.9 :
    state === "sad" ? 0.85 :
    state === "jumping" ? 1.25 :
    state === "dragging" ? 0.95 :
    1;

  const bodyRotate =
    state === "dizzy" ? [0, -15, 15, -10, 0] :
    state === "happy" ? [0, -6, 6, 0] :
    0;

  if (pos === null) return null;

  return (
    <>
      {/* Name Modal */}
      <Dialog open={showNameModal} onOpenChange={setShowNameModal}>
        <DialogContent className="sm:max-w-[400px] bg-black border border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>{t.creature.nameTitle}</DialogTitle>
            <DialogDescription className="text-gray-400">{t.creature.nameDesc}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder={t.creature.namePlaceholder}
              value={inputName}
              onChange={e => setInputName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && saveName()}
              className="bg-black border-white/20 text-white"
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button onClick={saveName} className="bg-white text-black hover:bg-gray-200 font-black">
              {t.creature.awaken}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Creature Container */}
      <div
        style={{
          position: "fixed",
          left: pos.x,
          top: pos.y,
          width: CREATURE_SIZE,
          zIndex: 9999,
          transition: isDragging ? "none" : "left 0.45s cubic-bezier(0.34,1.56,0.64,1), top 0.45s cubic-bezier(0.34,1.56,0.64,1)",
          cursor: isDragging ? "grabbing" : "grab",
          userSelect: "none",
          touchAction: "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {/* Speech bubble */}
        <AnimatePresence>
          {speechBubble && (
            <div
              style={{
                position: "absolute",
                bottom: CREATURE_SIZE + 8,
                left: "50%",
                transform: "translateX(-50%)",
                background: "white",
                color: "black",
                fontSize: 13,
                fontWeight: "bold",
                padding: "6px 10px",
                borderRadius: 6,
                whiteSpace: "nowrap",
                pointerEvents: "none",
                animation: "fadeInUp 0.25s ease",
              }}
            >
              {speechBubble}
              <div style={{
                position: "absolute",
                bottom: -6,
                left: "50%",
                transform: "translateX(-50%)",
                width: 0,
                height: 0,
                borderLeft: "6px solid transparent",
                borderRight: "6px solid transparent",
                borderTop: "6px solid white",
              }} />
            </div>
          )}
        </AnimatePresence>

        {/* Creature body */}
        <div
          style={{
            width: CREATURE_SIZE,
            height: CREATURE_SIZE,
            transform: `scale(${bodyScale}) rotate(${Array.isArray(bodyRotate) ? bodyRotate[Math.floor(Date.now() / 300) % bodyRotate.length] : bodyRotate}deg)`,
            transition: isDragging ? "none" : "transform 0.35s ease",
            position: "relative",
            filter: "drop-shadow(0 0 16px rgba(255,255,255,0.12))",
          }}
        >
          {/* Base */}
          <div style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, #2a2a2a, #000)",
            boxShadow: "inset -4px -4px 12px rgba(255,255,255,0.07)",
          }} />

          {/* Level 2 horns */}
          {level >= 2 && (
            <>
              <div style={{ position: "absolute", top: -10, left: 12, width: 10, height: 18, background: "#111", borderRadius: "50% 50% 0 0", transform: "rotate(-20deg)", border: "1px solid rgba(255,255,255,0.1)" }} />
              <div style={{ position: "absolute", top: -10, right: 12, width: 10, height: 18, background: "#111", borderRadius: "50% 50% 0 0", transform: "rotate(20deg)", border: "1px solid rgba(255,255,255,0.1)" }} />
            </>
          )}

          {/* Level 3 wings */}
          {level >= 3 && (
            <>
              <div style={{ position: "absolute", top: "40%", left: -18, width: 22, height: 14, background: "#111", borderRadius: "50% 0 0 50%", transform: "rotate(-15deg)", border: "1px solid rgba(255,255,255,0.1)" }} />
              <div style={{ position: "absolute", top: "40%", right: -18, width: 22, height: 14, background: "#111", borderRadius: "0 50% 50% 0", transform: "rotate(15deg)", border: "1px solid rgba(255,255,255,0.1)" }} />
            </>
          )}

          {/* Level 4 crown */}
          {level >= 4 && (
            <div style={{ position: "absolute", top: -22, left: "50%", transform: "translateX(-50%)", fontSize: 18 }}>👑</div>
          )}

          {/* Eyes */}
          <div style={{ position: "absolute", top: "34%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10 }}>
            {[0, 1].map(i => (
              <div key={i} style={{
                width: state === "dizzy" ? 12 : 10,
                height: 10,
                borderRadius: state === "dizzy" ? "2px" : "50%",
                backgroundColor: state === "dizzy" ? "#fff" : eyeColor,
                boxShadow: `0 0 8px ${eyeColor}`,
                transform: `scaleY(${eyeScaleY}) translate(${eyeOffsetX}px, ${eyeOffsetY}px) ${state === "dizzy" ? `rotate(${i === 0 ? 45 : -45}deg)` : ""}`,
                transition: "transform 0.15s ease, background-color 0.3s",
              }} />
            ))}
          </div>

          {/* Sad tear */}
          {state === "sad" && (
            <div style={{
              position: "absolute",
              top: "50%",
              right: "28%",
              width: 4,
              height: 8,
              background: "#93c5fd",
              borderRadius: "0 0 50% 50%",
              animation: "tearDrop 1.4s infinite",
            }} />
          )}

          {/* Dizzy stars */}
          {state === "dizzy" && (
            <div style={{ position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)", fontSize: 12, animation: "spin 0.6s linear infinite" }}>⭐</div>
          )}

          {/* Girl blush */}
          {girlMode && (
            <div style={{ position: "absolute", top: "54%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14 }}>
              {[0, 1].map(i => (
                <div key={i} style={{ width: 12, height: 6, background: "rgba(249,168,212,0.6)", borderRadius: "50%", filter: "blur(2px)" }} />
              ))}
            </div>
          )}

          {/* Happy/Euphoric particles */}
          {(state === "happy" || state === "euphoric") && [0, 1, 2, 3].map(i => (
            <div key={i} style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: girlMode ? 8 : 5,
              height: girlMode ? 8 : 5,
              background: girlMode ? "#f9a8d4" : "white",
              borderRadius: girlMode ? "50% 0" : "50%",
              boxShadow: girlMode ? "0 0 4px #f9a8d4" : "0 0 6px white",
              animation: `particle${i} 0.9s ease-out infinite`,
              animationDelay: `${i * 0.2}s`,
            }} />
          ))}
        </div>

        {/* Name + level */}
        {name && (
          <div style={{
            marginTop: 6,
            textAlign: "center",
            fontSize: 9,
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.35)",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            pointerEvents: "none",
          }}>
            {name} · {t.creature.lvl} {level}
          </div>
        )}

        {/* Girl mode toggle */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 2 }}>
          <button
            onClick={toggleGirlMode}
            style={{
              background: "rgba(0,0,0,0.6)",
              border: "none",
              padding: 4,
              borderRadius: 999,
              cursor: "pointer",
              lineHeight: 1,
            }}
          >
            <Heart size={10} style={{ color: girlMode ? "#ec4899" : "#6b7280", fill: girlMode ? "#ec4899" : "transparent" }} />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes tearDrop { 0%,100%{opacity:0;transform:translateY(0)} 50%{opacity:1;transform:translateY(12px)} }
        @keyframes spin { from{transform:translateX(-50%) rotate(0deg)} to{transform:translateX(-50%) rotate(360deg)} }
        @keyframes fadeInUp { from{opacity:0;transform:translateX(-50%) translateY(6px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
        @keyframes particle0 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(-30px,-35px) scale(0.2);opacity:0} }
        @keyframes particle1 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(30px,-35px) scale(0.2);opacity:0} }
        @keyframes particle2 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(-20px,-28px) scale(0.2);opacity:0} }
        @keyframes particle3 { 0%{transform:translate(-50%,-50%) scale(1);opacity:1} 100%{transform:translate(20px,-28px) scale(0.2);opacity:0} }
      `}</style>
    </>
  );
}
