import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingCart, Heart, User, LogOut, ChevronRight } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { count, openCart } = useCart();
  const { ids } = useWishlist();
  const { lang, setLang, t } = useLanguage();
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

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/shop", label: t.nav.shop },
    { href: "/help", label: t.nav.help },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-black/8 px-4 md:px-6 py-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between h-16 md:h-[70px]">

        {/* Logo */}
        <Link href="/" className="text-xl md:text-2xl font-black z-50 relative tracking-[0.2em] text-black">
          ONYX
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-10" dir="ltr">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-xs font-black uppercase tracking-[0.15em] transition-colors ${
                location === link.href
                  ? "text-black border-b-2 border-black pb-0.5"
                  : "text-neutral-500 hover:text-black"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Action Icons */}
        <div className="flex items-center gap-1 md:gap-2" dir="ltr">
          {/* Language */}
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="h-9 w-9 flex items-center justify-center text-neutral-500 hover:text-black transition-colors text-xs font-black tracking-wider"
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>

          {/* Wishlist */}
          <Link href="/wishlist">
            <button className="h-9 w-9 relative flex items-center justify-center text-neutral-500 hover:text-black transition-colors">
              <Heart size={18} className={ids.length > 0 ? "fill-black text-black" : ""} />
              {ids.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-black text-white text-[9px] font-black flex items-center justify-center rounded-full">
                  {ids.length}
                </span>
              )}
            </button>
          </Link>

          {/* Cart */}
          <button
            onClick={openCart}
            className="h-9 w-9 relative flex items-center justify-center text-neutral-500 hover:text-black transition-colors"
          >
            <ShoppingCart size={18} />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-black text-white text-[9px] font-black flex items-center justify-center rounded-full">
                {count}
              </span>
            )}
          </button>

          {/* Auth */}
          {isAuthenticated ? (
            <div className="relative hidden md:block" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="h-9 px-3 flex items-center gap-1.5 text-neutral-600 hover:text-black transition-colors text-xs font-black tracking-wider"
              >
                <User size={15} className="shrink-0" />
                <span className="truncate max-w-[90px]">{user?.name?.split(" ")[0]}</span>
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute top-full right-0 mt-2 bg-white border border-black/10 min-w-[180px] shadow-xl z-[100]"
                  >
                    <div className="px-4 py-3 border-b border-black/8">
                      <p className="text-black text-xs font-bold truncate">{user?.name}</p>
                      <p className="text-neutral-400 text-[10px] truncate">{user?.phone || user?.email}</p>
                    </div>
                    <Link href="/my-orders">
                      <button
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-neutral-600 hover:text-black hover:bg-neutral-50 transition-colors font-bold"
                      >
                        طلباتي
                      </button>
                    </Link>
                    {user?.isAdmin && (
                      <Link href="/admin">
                        <button
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-neutral-600 hover:text-black hover:bg-neutral-50 transition-colors font-bold"
                        >
                          لوحة التحكم
                        </button>
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-red-500 hover:bg-red-50 transition-colors font-bold flex items-center justify-end gap-2"
                    >
                      تسجيل الخروج
                      <LogOut size={12} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="hidden md:flex h-9 px-3 items-center gap-1.5 text-neutral-500 hover:text-black transition-colors text-xs font-black tracking-wider"
            >
              <User size={15} />
              {lang === "ar" ? "دخول" : "Login"}
            </button>
          )}

          {/* Mobile Hamburger */}
          <button
            className="md:hidden z-50 relative h-9 w-9 flex items-center justify-center text-black"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Full-Screen Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.25 }}
            className="fixed inset-0 bg-white z-40 flex flex-col overflow-y-auto"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-black/8 sticky top-0 bg-white z-10">
              <span className="text-xl font-black tracking-[0.2em] text-black">ONYX</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-10 h-10 flex items-center justify-center bg-black/5 rounded-full text-black hover:bg-black/10 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Nav Links */}
            <nav className="flex flex-col px-6 pt-4">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between py-5 border-b border-black/6 transition-colors ${
                    location === link.href
                      ? "text-black"
                      : "text-black/70 hover:text-black"
                  }`}
                >
                  <span className="text-2xl font-black uppercase tracking-widest">{link.label}</span>
                  {location === link.href && (
                    <span className="w-2 h-2 rounded-full bg-black" />
                  )}
                </Link>
              ))}
            </nav>

            {/* User Section */}
            <div className="px-6 pt-6 pb-10 mt-auto">
              {isAuthenticated ? (
                <div className="bg-black/4 rounded-2xl p-5 space-y-1">
                  <div className="pb-4 mb-2 border-b border-black/8">
                    <p className="text-base font-black text-black">{user?.name}</p>
                    <p className="text-sm text-neutral-500 mt-0.5">{user?.phone || user?.email}</p>
                  </div>
                  <Link href="/my-orders" onClick={() => setMobileOpen(false)}>
                    <div className="flex items-center justify-between w-full py-3.5 text-black/80 hover:text-black transition-colors cursor-pointer">
                      <span className="text-sm font-bold uppercase tracking-wider">طلباتي</span>
                      <ChevronRight size={16} className="rotate-180 text-black/40" />
                    </div>
                  </Link>
                  {user?.isAdmin && (
                    <Link href="/admin" onClick={() => setMobileOpen(false)}>
                      <div className="flex items-center justify-between w-full py-3.5 text-black/80 hover:text-black transition-colors cursor-pointer border-t border-black/6">
                        <span className="text-sm font-bold uppercase tracking-wider">لوحة التحكم</span>
                        <ChevronRight size={16} className="rotate-180 text-black/40" />
                      </div>
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); setMobileOpen(false); }}
                    className="w-full flex items-center justify-between py-3.5 text-red-500 hover:text-red-600 transition-colors border-t border-black/6 mt-1"
                  >
                    <span className="text-sm font-bold uppercase tracking-wider">تسجيل الخروج</span>
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { setMobileOpen(false); openAuthModal(); }}
                  className="w-full bg-black text-white font-black uppercase tracking-widest py-5 text-sm rounded-2xl hover:bg-black/90 transition-colors"
                >
                  {lang === "ar" ? "تسجيل الدخول" : "Login"}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
