import { ReactNode, useEffect } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { useTheme } from "@/hooks/useTheme";
import { CartDrawer } from "@/components/CartDrawer";
import AIChat from "@/components/AIChat";

export function Layout({ children }: { children: ReactNode }) {
  const { theme } = useTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      theme === "dark"
        ? "bg-black text-white"
        : "bg-white text-black"
    }`}>
      <style>{`
        :root[data-theme="dark"] {
          --onyx-bg: #000000;
          --onyx-surface: #0a0a0a;
          --onyx-hover: rgba(255,255,255,0.06);
          --onyx-text: #ffffff;
          --onyx-muted: #6b7280;
          --onyx-border: rgba(255,255,255,0.10);
        }
        :root[data-theme="light"] {
          --onyx-bg: #f9f9f9;
          --onyx-surface: #ffffff;
          --onyx-hover: rgba(0,0,0,0.04);
          --onyx-text: #000000;
          --onyx-muted: #6b7280;
          --onyx-border: rgba(0,0,0,0.12);
        }
        .bg-onyx-bg { background-color: var(--onyx-bg); }
        .bg-onyx-surface { background-color: var(--onyx-surface); }
        .bg-onyx-hover { background-color: var(--onyx-hover); }
        .text-onyx-text { color: var(--onyx-text); }
        .text-onyx-muted { color: var(--onyx-muted); }
        .border-onyx-border { border-color: var(--onyx-border); }
        .fill-onyx-text { fill: var(--onyx-text); }
      `}</style>
      <Navbar />
      <CartDrawer />
      <AIChat />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
