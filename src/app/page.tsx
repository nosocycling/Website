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
        <a
          href="#join"
          className="btn-hand btn-hand-md mt-8 inline-block whitespace-nowrap bg-[var(--accent)] px-7 py-2.5 text-black hover:opacity-80"
        >
          Werde Teil der Community
        </a>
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
