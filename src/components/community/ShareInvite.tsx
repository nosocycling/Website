"use client";

import { useState } from "react";

/** The member's personal invite link: share sheet on phones, copy elsewhere, WhatsApp as a shortcut. */
export function ShareInvite({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const text = "Chum mit is NOSO! Mit dem Link bisch dabei:";

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "NOSO Ihladig", text, url });
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="truncate rounded-xl bg-neutral-100 px-4 py-3 font-mono text-xs text-foreground/70">{url}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={share}
          className="flex-1 rounded-full bg-neutral-950 px-5 py-3 text-sm font-bold uppercase tracking-wide text-white active:scale-[0.98]"
        >
          {copied ? "Kopiert ✓" : "Link teilen"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-foreground/15 px-5 py-3 text-sm font-bold uppercase tracking-wide"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
}
