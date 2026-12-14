"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/members", label: "Übersicht" },
  { href: "/members/kit-builder", label: "Kit zämestelle" },
];

/** Small tab row on top of the members area. */
export function MembersNav() {
  const path = usePathname();
  return (
    <nav aria-label="Members" className="border-b border-foreground/10">
      <ul className="mx-auto flex max-w-xl gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none]">
        {LINKS.map((l) => {
          const on = path === l.href;
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={`block rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide ${
                  on ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15"
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
