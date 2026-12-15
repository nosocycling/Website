import { LookbookTeaser } from "@/components/lookbook/LookbookTeaser";
import { CalendarList } from "@/components/calendar/CalendarList";
import { HeroStrip } from "@/components/hero/HeroStrip";
import { LoadingScreen } from "@/components/LoadingScreen";
import StickerPeel from "@/components/sticker/StickerPeel";
import { ScrollToHash } from "@/components/ScrollToHash";
import { FriendsJoin } from "@/components/friends/FriendsJoin";
import { NextRideDate } from "@/components/friends/NextRideDate";
import { EndRide } from "@/components/friends/EndRide";

export default function Home() {
  return (
    <div className="relative">
      <LoadingScreen />
      <ScrollToHash />

      {/* a peelable street sticker, first stuck across the seam between the hero and the next section;
          the layer covers the whole page, so it can be dragged anywhere */}
      <div className="pointer-events-none absolute inset-0 z-30">
        <StickerPeel
          imageSrc="/stickers/star-sticker.webp"
          alt="NOSO Stern-Sticker"
          className="pointer-events-auto"
          initialPosition={{ x: "max(90px, 22%)", y: "100svh" }}
          width={150}
          finish="holo"
          peelBackHoverPct={8}
          peelBackActivePct={30}
          rotate={22}
          curlRadius={32}
          lightingIntensity={0.75}
        />
      </div>

      {/* 1 · Fotoband */}
      <HeroStrip />

      {/* 2 · Wieso? Ein Statement, sonst nichts */}
      <section id="vision" className="mx-auto max-w-5xl px-5 py-28 sm:py-40">
        <p className="font-salted -rotate-3 text-2xl text-[var(--accent)] sm:text-3xl">wieso NOSO?</p>
        <h2 className="mt-4 text-[clamp(2.6rem,11vw,6.5rem)] font-black uppercase leading-[0.9] tracking-tighter">
          Uns nervt, dass Velokleider so teuer sind und sich auf dem Velo niemand kennt.
        </h2>
      </section>

      {/* 3 · Lookbook: drei Kits, Produktion, Katalog-Cover */}
      <LookbookTeaser />

      {/* 4 · NOSO joinen */}
      <FriendsJoin date={<NextRideDate />} />

      {/* 5 · Kalender: nächste Termine, .ics pro Termin, Abo */}
      <CalendarList />

      {/* 6 · Ende: der Velofahrer fährt rein, "Du bisch am Änd vo de Siite aacho", dann ein grosser Knopf */}
      <EndRide />
    </div>
  );
}
