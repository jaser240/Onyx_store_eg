import { useState, useEffect, useCallback } from "react";

const KEY = "onyx_recently_viewed";
const MAX = 8;

export function useRecentlyViewed() {
  const [ids, setIds] = useState<number[]>(() => {
    try {
      const stored = localStorage.getItem(KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const addViewed = useCallback((id: number) => {
    setIds(prev => {
      const filtered = prev.filter(i => i !== id);
      const next = [id, ...filtered].slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const clearViewed = useCallback(() => {
    setIds([]);
    try { localStorage.removeItem(KEY); } catch {}
  }, []);

  return { ids, addViewed, clearViewed };
}
