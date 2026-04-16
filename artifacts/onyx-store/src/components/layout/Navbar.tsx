import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingCart, Heart, User, LogOut } from "lucide-react";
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
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-white z-40 flex flex-col pt-20 pb-10 px-8"
          >
            <nav className="flex flex-col gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`text-3xl font-black uppercase tracking-widest py-3 border-b border-black/6 transition-colors ${
                    location === link.href ? "text-black" : "text-neutral-400"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-8 flex flex-col gap-3">
              {isAuthenticated ? (
                <>
                  <div className="py-3 border-b border-black/6">
                    <p className="text-sm font-bold text-black">{user?.name}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">{user?.phone || user?.email}</p>
                  </div>
                  <Link href="/my-orders" onClick={() => setMobileOpen(false)}>
                    <button className="w-full text-right text-sm font-bold uppercase tracking-wider text-neutral-600 py-2">
                      طلباتي
                    </button>
                  </Link>
                  {user?.isAdmin && (
                    <Link href="/admin" onClick={() => setMobileOpen(false)}>
                      <button className="w-full text-right text-sm font-bold uppercase tracking-wider text-neutral-600 py-2">
                        لوحة التحكم
                      </button>
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); setMobileOpen(false); }}
                    className="w-full text-right text-sm font-bold uppercase tracking-wider text-red-500 py-2 flex items-center justify-between"
                  >
                    تسجيل الخروج
                    <LogOut size={16} />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setMobileOpen(false); openAuthModal(); }}
                  className="w-full bg-black text-white font-black uppercase tracking-widest py-4 text-sm mt-2"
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
