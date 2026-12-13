"use client";

import { usePathname } from "next/navigation";

// Renders its children on every page except the homepage (whose full-screen hero runs under the header).
export function HideOnHome({ children }: { children: React.ReactNode }) {
  return usePathname() === "/" ? null : <>{children}</>;
}
