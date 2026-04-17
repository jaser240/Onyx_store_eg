import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface WishlistItem {
  id: number;
  name?: string;
  price?: number;
  imageUrl?: string;
}

interface WishlistContextType {
  ids: number[];
  items: WishlistItem[];
  toggle: (id: number, meta?: Omit<WishlistItem, "id">) => void;
  has: (id: number) => boolean;
  isOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>(() => {
    try {
      const saved = localStorage.getItem("onyx_wishlist_v2");
      if (saved) return JSON.parse(saved);
      const oldIds = localStorage.getItem("onyx_wishlist");
      if (oldIds) {
        const ids: number[] = JSON.parse(oldIds);
        return ids.map(id => ({ id }));
      }
      return [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("onyx_wishlist_v2", JSON.stringify(items));
    localStorage.setItem("onyx_wishlist", JSON.stringify(items.map(i => i.id)));
  }, [items]);

  const toggle = (id: number, meta?: Omit<WishlistItem, "id">) => {
    setItems(prev => {
      const exists = prev.find(i => i.id === id);
      if (exists) return prev.filter(i => i.id !== id);
      return [...prev, { id, ...meta }];
    });
  };

  const has = (id: number) => items.some(i => i.id === id);
  const ids = items.map(i => i.id);

  return (
    <WishlistContext.Provider value={{ ids, items, toggle, has, isOpen, openWishlist: () => setIsOpen(true), closeWishlist: () => setIsOpen(false) }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
