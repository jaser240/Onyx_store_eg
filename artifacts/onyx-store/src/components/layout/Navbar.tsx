import { Link, useLocation } from "wouter";
import { Menu, X, ShoppingCart, Heart, User, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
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
  const { lang, setLang } = useLanguage();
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
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const isAr = lang === "ar";

  const navLinks = [
    { href: "/", label: isAr ? "الرئيسية" : "Home" },
    { href: "/shop", label: isAr ? "المتجر" : "Shop" },
    { href: "/help", label: isAr ? "المساعدة" : "Help" },
  ];

  return (
    <>
      {/* Navbar Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-black/10 px-4 md:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16 md:h-[70px]">

          {/* Logo */}
          <Link href="/" className="text-xl md:text-2xl font-black tracking-[0.2em] text-black">
            ONYX
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-10" dir="ltr">
            {navLinks.map((link) => (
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
            {user?.isAdmin && (
              <Link
                href="/admin"
                className={`text-xs font-black uppercase tracking-[0.15em] transition-colors ${
                  location === "/admin"
                    ? "text-black border-b-2 border-black pb-0.5"
                    : "text-neutral-500 hover:text-black"
                }`}
              >
                Admin
              </Link>
            )}
          </div>

          {/* Right Icons */}
          <div className="flex items-center gap-1 md:gap-2" dir="ltr">
            {/* Language Toggle */}
            <button
              onClick={() => setLang(isAr ? "en" : "ar")}
              className="h-9 w-9 flex items-center justify-center text-neutral-500 hover:text-black transition-colors text-xs font-black tracking-wider"
            >
              {isAr ? "EN" : "ع"}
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

            {/* Auth - Desktop only */}
            {isAuthenticated ? (
              <div className="relative hidden md:block" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="h-9 px-3 flex items-center gap-1.5 text-neutral-600 hover:text-black transition-colors text-xs font-black tracking-wider"
                >
                  <User size={15} className="shrink-0" />
                  <span className="truncate max-w-[90px]">{user?.name?.split(" ")[0]}</span>
                </button>
                {userMenuOpen && (
                  <div className="absolute top-full right-0 mt-2 bg-white border border-black/10 min-w-[180px] shadow-xl z-[200]">
                    <div className="px-4 py-3 border-b border-black/10">
                      <p className="text-black text-xs font-bold truncate">{user?.name}</p>
                      <p className="text-neutral-400 text-[10px] truncate">{user?.phone || user?.email}</p>
                    </div>
                    <Link href="/my-orders">
                      <button onClick={() => setUserMenuOpen(false)} className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-neutral-600 hover:text-black hover:bg-neutral-50 transition-colors font-bold">
                        {isAr ? "طلباتي" : "My Orders"}
                      </button>
                    </Link>
                    {user?.isAdmin && (
                      <Link href="/admin">
                        <button onClick={() => setUserMenuOpen(false)} className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-neutral-600 hover:text-black hover:bg-neutral-50 transition-colors font-bold">
                          {isAr ? "لوحة التحكم" : "Admin Panel"}
                        </button>
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="w-full text-right px-4 py-2.5 text-xs uppercase tracking-widest text-red-500 hover:bg-red-50 transition-colors font-bold flex items-center justify-end gap-2"
                    >
                      {isAr ? "تسجيل الخروج" : "Logout"}
                      <LogOut size={12} />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={openAuthModal}
                className="hidden md:flex h-9 px-3 items-center gap-1.5 text-neutral-500 hover:text-black transition-colors text-xs font-black tracking-wider"
              >
                <User size={15} />
                {isAr ? "دخول" : "Login"}
              </button>
            )}

            {/* Mobile Hamburger */}
            <button
              className="md:hidden h-9 w-9 flex items-center justify-center text-black hover:bg-black/5 rounded-lg transition-colors"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── MOBILE FULL-SCREEN MENU (Nike Style) ── */}
      <div
        className="md:hidden"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          backgroundColor: "#ffffff",
          transform: mobileOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.35s cubic-bezier(0.77,0,0.18,1)",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
        }}
        dir={isAr ? "rtl" : "ltr"}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-black/8">
          <span className="text-xl font-black tracking-[0.2em] text-black">ONYX</span>
          <button
            onClick={() => setMobileOpen(false)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-black/5 text-black hover:bg-black/10 transition-colors"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex flex-col px-6 pt-2 flex-1">
          {navLinks.map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between py-5 border-b border-black/8 group"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span
                className={`text-3xl font-black uppercase tracking-widest transition-colors ${
                  location === link.href ? "text-black" : "text-black/50 group-hover:text-black"
                }`}
              >
                {link.label}
              </span>
              {location === link.href && <span className="w-2 h-2 rounded-full bg-black shrink-0" />}
            </Link>
          ))}

          {/* Admin - only if isAdmin */}
          {user?.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between py-5 border-b border-black/8 group"
            >
              <span className={`text-3xl font-black uppercase tracking-widest transition-colors ${location === "/admin" ? "text-black" : "text-black/50 group-hover:text-black"}`}>
                {isAr ? "الأدمن" : "Admin"}
              </span>
              {location === "/admin" && <span className="w-2 h-2 rounded-full bg-black shrink-0" />}
            </Link>
          )}
        </nav>

        {/* Bottom: Login / User */}
        <div className="px-6 py-8">
          {isAuthenticated ? (
            <div className="space-y-0 border border-black/10 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 bg-black/3 border-b border-black/8">
                <p className="text-sm font-black text-black">{user?.name}</p>
                <p className="text-xs text-neutral-400 mt-0.5">{user?.phone || user?.email}</p>
              </div>
              <Link href="/my-orders" onClick={() => setMobileOpen(false)}>
                <div className="flex items-center justify-between px-5 py-4 hover:bg-black/3 transition-colors cursor-pointer border-b border-black/8">
                  <span className="text-sm font-bold uppercase tracking-wider text-black/80">{isAr ? "طلباتي" : "My Orders"}</span>
                  <span className="text-black/30 text-lg">{isAr ? "←" : "→"}</span>
                </div>
              </Link>
              <button
                onClick={() => { logout(); setMobileOpen(false); }}
                className="w-full flex items-center justify-between px-5 py-4 text-red-500 hover:bg-red-50 transition-colors"
              >
                <span className="text-sm font-bold uppercase tracking-wider">{isAr ? "تسجيل الخروج" : "Logout"}</span>
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => { setMobileOpen(false); setTimeout(openAuthModal, 350); }}
              className="w-full bg-black text-white font-black uppercase tracking-widest py-5 text-sm rounded-2xl hover:bg-black/85 active:scale-[0.98] transition-all"
            >
              {isAr ? "تسجيل الدخول" : "Login"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
