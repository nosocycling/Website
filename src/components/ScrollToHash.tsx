"use client";

import Link from "next/link";
import { useEffect } from "react";

/*
 * Where the home page starts.
 * - Opened by a link from outside, typed in or reloaded: always at the very top (the hero), also when the link has a
 *   "#section" in it (old shared links like "/#join"). The browser's own scroll restoration is off, otherwise phones
 *   reopen the page somewhere in the middle.
 * - Coming back with "Zrugg" from the lookbook (or the browser's back button): where you left the home page.
 * - Coming from another page of the site with a link like "/#join": at that section (Next's own hash scroll runs before the long
 *   page has its full height and lands too early). The hash is then taken out of the address again, so a reload or
 *   a shared link starts at the top.
 */

const KEY_Y = "noso:home-y";
const KEY_RETURN = "noso:home-return";

/** set once the home page has been shown in this tab: later mounts come from navigating inside the site */
let shownBefore = false;

/** the home page was opened directly (link from outside, typed in, reload), not reached by a click on the site */
function openedDirectly() {
  if (shownBefore) return false;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  try {
    return !nav || new URL(nav.name).pathname === location.pathname;
  } catch {
    return true;
  }
}

/** call before going back to the home page: it then opens where it was left */
export function markHomeReturn() {
  try {
    sessionStorage.setItem(KEY_RETURN, "1");
  } catch {}
}

/** browser history: no automatic scroll restoration; the back button also counts as "return" */
export function ScrollMemory() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onPop = () => location.pathname === "/" && markHomeReturn();
    // Safari can bring back a whole page from its cache (no reload, no React effects): the home page starts at the top
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted && location.pathname === "/") window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);
  return null;
}

/** the "Zrugg" link back to the home page, at the place you came from */
export function BackHomeLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Link href="/" scroll={false} onClick={markHomeReturn} className={className}>
      {children}
    </Link>
  );
}

export function ScrollToHash() {
  useEffect(() => {
    const direct = openedDirectly();
    const hash = direct ? "" : decodeURIComponent(location.hash.slice(1));
    if (direct && location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    let back = false;
    try {
      back = !direct && sessionStorage.getItem(KEY_RETURN) === "1"; // cleared below, once the page has settled
    } catch {}

    let go: () => void;
    if (hash) {
      go = () => document.getElementById(hash)?.scrollIntoView({ behavior: "instant", block: "start" });
    } else if (back) {
      let y = 0;
      try {
        y = Number(sessionStorage.getItem(KEY_Y)) || 0;
      } catch {}
      go = () => window.scrollTo({ top: y, behavior: "instant" });
    } else {
      go = () => window.scrollTo({ top: 0, behavior: "instant" });
    }

    // repeat a few times while the page is still growing (images, fonts); stop as soon as the visitor scrolls
    let timers = [0, 50, 150, 350, 700].map((ms) => window.setTimeout(go, ms));
    const stop = () => {
      if (!hash && !back) return; // the top is always enforced while the page settles
      timers.forEach(clearTimeout);
      timers = [];
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    inputs.forEach((t) => window.addEventListener(t, stop, { passive: true, once: true }));

    // after that, remember the position for the way back
    let saving = false;
    const ready = window.setTimeout(() => {
      saving = true;
      shownBefore = true;
      try {
        sessionStorage.removeItem(KEY_RETURN);
      } catch {}
      if (hash) history.replaceState(history.state, "", location.pathname + location.search);
    }, 750);
    let raf = 0;
    const onScroll = () => {
      if (!saving || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          sessionStorage.setItem(KEY_Y, String(Math.round(window.scrollY)));
        } catch {}
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      stop();
      clearTimeout(ready);
      cancelAnimationFrame(raf);
      inputs.forEach((t) => window.removeEventListener(t, stop));
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
