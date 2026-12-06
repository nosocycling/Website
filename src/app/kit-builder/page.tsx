import type { Metadata } from "next";
import { KitBuilder } from "./KitBuilder";

export const metadata: Metadata = { title: "Kit Builder" };

export default function KitBuilderPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Kit Builder</h1>
      <p className="mt-4 max-w-xl text-foreground/60">
        Jersey aus der einen Kollektion, Bib aus der anderen? Stell dir dein Kit zusammen.
      </p>
      <div className="mt-12">
        <KitBuilder />
      </div>
    </div>
  );
}
