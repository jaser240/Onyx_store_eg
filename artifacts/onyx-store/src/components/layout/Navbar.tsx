import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingCart, Sun, Moon, Heart, User, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/hooks/useCart";
import { useTheme } from "@/hooks/useTheme";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { count, openCart } = useCart();
  const { theme, toggle: toggleTheme } = useTheme();
  const { ids } = useWishlist();
  const { lang, setLang, t, dir } = useLanguage();
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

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

          {/* User Auth Button */}
          {isAuthenticated ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="h-9 px-3 flex items-center gap-2 border border-onyx-border text-onyx-text hover:border-onyx-text/50 transition-colors text-xs font-black tracking-wider max-w-[120px]"
              >
                <User size={14} className="shrink-0" />
                <span className="truncate">{user?.name?.split(" ")[0]}</span>
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute top-full right-0 mt-2 bg-zinc-950 border border-white/10 min-w-[160px] shadow-2xl z-[100]"
                  >
                    <div className="px-4 py-3 border-b border-white/10">
                      <p className="text-white text-xs font-bold truncate">{user?.name}</p>
                      <p className="text-white/40 text-[10px] truncate">{user?.phone || user?.email}</p>
                    </div>
                    {user?.isAdmin && (
                      <Link href="/admin">
                        <button
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-xs uppercase tracking-widest text-white/70 hover:text-white hover:bg-white/5 transition-colors font-bold"
                        >
                          Admin Panel
                        </button>
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs uppercase tracking-widest text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors font-bold flex items-center gap-2"
                    >
                      <LogOut size={12} />
                      تسجيل الخروج
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="h-9 px-3 flex items-center gap-1.5 border border-onyx-border text-onyx-muted hover:text-onyx-text hover:border-onyx-text/50 transition-colors text-xs font-black tracking-wider"
            >
              <User size={14} />
              {lang === "ar" ? "دخول" : "Login"}
            </button>
          )}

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
            {!isAuthenticated && (
              <button
                onClick={() => { setMobileOpen(false); openAuthModal(); }}
                className="text-xl font-black uppercase tracking-widest text-green-400"
              >
                {lang === "ar" ? "تسجيل الدخول" : "Login"}
              </button>
            )}
            {isAuthenticated && (
              <button
                onClick={() => { logout(); setMobileOpen(false); }}
                className="text-xl font-black uppercase tracking-widest text-red-400"
              >
                {lang === "ar" ? "خروج" : "Logout"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
