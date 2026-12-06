import { orderWindow } from "@/data/collections";
import { PlaceholderBadge } from "./Placeholder";

export function OrderWindowBanner() {
  return (
    <div className="border-b border-foreground/10 bg-foreground/[0.03] text-foreground/70">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-5 py-2 text-xs font-bold uppercase tracking-widest">
        <span className={`h-2 w-2 rounded-full ${orderWindow.open ? "bg-[var(--accent)]" : "bg-foreground/30"}`} />
        {orderWindow.open ? "Bestellfenster offen" : "Bestellfenster geschlossen"} · {orderWindow.label}
        <span className="hidden sm:inline [&>span]:border-black [&>span]:text-black"><PlaceholderBadge /></span>
      </div>
    </div>
  );
}
