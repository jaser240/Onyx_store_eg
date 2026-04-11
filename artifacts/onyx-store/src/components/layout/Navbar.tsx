import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingCart, Sun, Moon, Heart } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/hooks/useCart";
import { useTheme } from "@/hooks/useTheme";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { count, openCart } = useCart();
  const { theme, toggle: toggleTheme } = useTheme();
  const { ids } = useWishlist();
  const { lang, setLang, t, dir } = useLanguage();

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/shop", label: t.nav.shop },
    { href: "/help", label: t.nav.help },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 text-onyx-text px-6 py-5 backdrop-blur-md bg-onyx-bg/80 border-b border-onyx-border">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link href="/" className="text-2xl font-black z-50 relative tracking-widest">ONYX</Link>

        <div className="hidden md:flex space-x-10 items-center" dir="ltr">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-bold uppercase tracking-widest hover:text-onyx-text/70 transition-colors ${location === link.href ? "text-onyx-text border-b border-onyx-text pb-0.5" : "text-onyx-muted"}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2" dir="ltr">
          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="h-9 px-3 flex items-center justify-center border border-onyx-border text-onyx-muted hover:text-onyx-text hover:border-onyx-text/50 transition-colors text-xs font-black tracking-wider"
            title={lang === "ar" ? "Switch to English" : "تحويل للعربية"}
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 flex items-center justify-center border border-onyx-border text-onyx-muted hover:text-onyx-text hover:border-onyx-text/50 transition-colors"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Wishlist */}
          <Link href="/wishlist">
            <button className="w-9 h-9 relative flex items-center justify-center border border-onyx-border text-onyx-muted hover:text-onyx-text hover:border-onyx-text/50 transition-colors">
              <Heart size={16} className={ids.length > 0 ? "fill-red-500 text-red-500" : ""} />
              {ids.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-black flex items-center justify-center rounded-full">
                  {ids.length}
                </span>
              )}
            </button>
          </Link>

          {/* Cart */}
          <button
            onClick={openCart}
            className="w-9 h-9 relative flex items-center justify-center border border-onyx-border text-onyx-muted hover:text-onyx-text hover:border-onyx-text/50 transition-colors"
          >
            <ShoppingCart size={16} />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-onyx-text text-onyx-bg text-[9px] font-black flex items-center justify-center rounded-full">
                {count}
              </span>
            )}
          </button>

          <button
            className="md:hidden z-50 relative text-onyx-text"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 bg-onyx-bg flex flex-col items-center justify-center space-y-8 text-3xl z-40"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`font-black uppercase tracking-widest hover:text-onyx-muted transition-colors ${location === link.href ? "text-onyx-text" : "text-onyx-muted"}`}
              >
                {link.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
