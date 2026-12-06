/** Markiert Inhalte, die noch ersetzt werden müssen. */
export function PlaceholderBadge({ label = "Platzhalter" }: { label?: string }) {
  return (
    <span className="inline-block rounded-full border border-dashed border-yellow-400 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-yellow-400">
      {label}
    </span>
  );
}

/** Farbige Fläche anstelle eines Bildes, bis Renderings/Fotos da sind. */
export function ImagePlaceholder({
  color,
  label,
  className = "",
}: {
  color: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-end overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${color}, #0a0a0a 140%)` }}
    >
      <span className="m-3 rounded bg-background/60 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-foreground/80">
        Bild folgt · {label}
      </span>
    </div>
  );
}
