"use client";

import { useEffect } from "react";

/**
 * Coming from another page with a link like "/#join": scroll to that section once the page is there.
 * (Next's own hash scroll runs before the long home page has its full height, and then lands too early.)
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
    const t = [requestAnimationFrame(go), setTimeout(go, 300)];
    return () => {
      cancelAnimationFrame(t[0] as number);
      clearTimeout(t[1]);
    };
  }, []);
  return null;
}
