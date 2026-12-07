import type { Metadata } from "next";
import { PlaceholderBadge } from "@/components/Placeholder";
import { faqs } from "@/data/faq";

export const metadata: Metadata = { title: "FAQ" };



export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <div className="flex items-center gap-4">
        <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">FAQ</h1>
        <PlaceholderBadge label="Texte prüfen" />
      </div>
      <div className="mt-12 divide-y divide-foreground/10 border-y border-foreground/10">
        {faqs.map((f) => (
          <details key={f.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold">
              {f.q}
              <span className="text-[var(--accent)] transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-foreground/60">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
