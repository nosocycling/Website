import Link from "next/link";
import { Suspense } from "react";
import { collections } from "@/data/collections";
import { ImagePlaceholder } from "@/components/Placeholder";
import { HeroStrip } from "@/components/hero/HeroStrip";
import { LoadingScreen } from "@/components/LoadingScreen";
import StickerPeel from "@/components/sticker/StickerPeel";
import { FriendsJoin } from "@/components/friends/FriendsJoin";
import { NextRideDate, NEXT_RIDE_FALLBACK } from "@/components/friends/NextRideDate";

export default function Home() {
  return (
    <>
      <LoadingScreen />

      {/* 1 · Fotoband */}
      <HeroStrip />

      {/* a peelable street sticker stuck across the seam between the hero and the next section */}
      <div className="relative z-30 h-0">
        <div className="pointer-events-none absolute inset-x-0 top-[-160px] h-[320px]">
          <StickerPeel
            imageSrc="/stickers/star-sticker.webp"
            alt="NOSO Stern-Sticker"
            className="pointer-events-auto"
            initialPosition={{ x: "max(90px, 22%)", y: "50%" }}
            width={150}
            finish="holo"
            peelBackHoverPct={8}
            peelBackActivePct={30}
            rotate={22}
            curlRadius={32}
            lightingIntensity={0.75}
          />
        </div>
      </div>

      {/* 2 · Wieso? (Vision, Elevator Pitch) · PROVISORISCHER TEXT, wird noch überarbeitet */}
      <section id="vision" className="mx-auto max-w-3xl px-5 pb-20 pt-28 sm:pt-36">
        <p className="font-salted -rotate-3 text-xl text-[var(--accent)]">wieso NOSO?</p>
        <h2 className="mt-3 text-[clamp(2rem,8.5vw,3.75rem)] font-black uppercase leading-[0.95] tracking-tighter">
          Uns nervt, dass Velokleider so teuer sind und sich auf dem Velo niemand kennt.
        </h2>
        <p className="mt-6 text-lg text-foreground/70 sm:text-xl">
          Das wollen wir ändern. Fair bepreiste Kits, nur auf Bestellung gemacht, und eine Community, mit der du
          jeden Sonntag fährst.
        </p>
        <Link
          href="/join"
          className="mt-8 inline-block rounded-full bg-[var(--accent)] px-7 py-3 font-bold uppercase tracking-wide text-black hover:opacity-80"
        >
          Werde Teil der Community
        </Link>
      </section>

      {/* 3 · Lookbook · ALTER PLATZHALTER, wird als nächste Section neu gebaut */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Kollektionen</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {collections.map((c) => (
            <Link key={c.slug} href={`/lookbook/${c.slug}`} className="group block">
              <ImagePlaceholder color={c.accent} label={`${c.name} Key Visual`} className="aspect-[4/5] rounded-2xl transition group-hover:scale-[0.98]" />
              <div className="mt-4 flex items-baseline justify-between">
                <h3 className="text-3xl font-black uppercase tracking-tighter">{c.name}</h3>
                <span className="text-sm text-foreground/50">{c.season}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4 · NOSO joinen */}
      <FriendsJoin
        date={
          <Suspense fallback={NEXT_RIDE_FALLBACK}>
            <NextRideDate />
          </Suspense>
        }
      />

      {/* 5 · Kalender · kommt in einem späteren Schritt (simpel, mit .ics und Abo) */}
      <section id="kalender" className="mx-auto max-w-3xl px-5 py-20">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Kalender</h2>
        <p className="mt-4 text-foreground/60">Kommt bald.</p>
      </section>
    </>
  );
}
