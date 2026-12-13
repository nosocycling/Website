"use client";

import { useEffect, useState } from "react";

/*
 * Loading screen for the homepage. It is in the HTML from the start but invisible; only if the first photo
 * of the hero is not there after ~0.35 s does it fade in (pure CSS delay, globals.css → .loading-screen),
 * so on a fast connection nobody sees it. It leaves as soon as the hero is ready, at the latest after 6 s.
 */
export function LoadingScreen() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const finish = () => setDone(true);
    if (document.documentElement.dataset.heroReady) {
      queueMicrotask(finish); // hero was ready before this ran
      return;
    }
    window.addEventListener("noso:hero-ready", finish);
    window.addEventListener("load", finish);
    const t = window.setTimeout(finish, 6000);
    return () => {
      window.removeEventListener("noso:hero-ready", finish);
      window.removeEventListener("load", finish);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <div aria-hidden className={`loading-screen ${done ? "is-done" : ""}`}>
      <div className="loading-inner">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny SVG */}
        <img src="/brand/noso-logo-black.svg" alt="" width={140} height={40} className="loading-logo h-10 w-auto" />
        <span className="loading-bar" />
      </div>
    </div>
  );
}
