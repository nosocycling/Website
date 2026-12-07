"use client";

import { usePathname } from "next/navigation";

// The homepage opens with a full-screen hero and no navigation; everything else keeps the header.
export function HideOnHome({ children }: { children: React.ReactNode }) {
  return usePathname() === "/" ? null : <>{children}</>;
}
