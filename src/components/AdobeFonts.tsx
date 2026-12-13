"use client";

import { useEffect } from "react";

/*
 * Adobe Fonts (Typekit) stylesheet for "Salted". Salted is only used for small hand-written extras, so the
 * stylesheet is added after the page is up instead of in <head>: it no longer holds back the first screen.
 */
const HREF = "https://use.typekit.net/spe5rxg.css";

export function AdobeFonts() {
  useEffect(() => {
    if (document.querySelector(`link[href="${HREF}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = HREF;
    document.head.appendChild(link);
  }, []);
  return null;
}
