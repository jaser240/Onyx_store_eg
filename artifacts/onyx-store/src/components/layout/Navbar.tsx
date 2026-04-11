import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: "/", label: "HOME" },
    { href: "/shop", label: "SHOP" },
    { href: "/help", label: "HELP" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 mix-blend-difference text-white px-6 py-6 font-bold tracking-widest uppercase">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link href="/" className="text-2xl z-50 relative">ONYX</Link>
        
        <div className="hidden md:flex space-x-12">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={`hover:text-gray-400 transition-colors ${location === link.href ? "text-white" : "text-gray-500"}`}>
              {link.label}
            </Link>
          ))}
        </div>

        <button 
          className="md:hidden z-50 relative"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 bg-black flex flex-col items-center justify-center space-y-8 text-3xl"
          >
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)} className={`hover:text-gray-400 transition-colors ${location === link.href ? "text-white" : "text-gray-500"}`}>
                {link.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
