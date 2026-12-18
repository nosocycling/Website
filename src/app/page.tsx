import { LookbookTeaser } from "@/components/lookbook/LookbookTeaser";
import { CalendarList } from "@/components/calendar/CalendarList";
import { HeroStrip } from "@/components/hero/HeroStrip";
import { LoadingScreen } from "@/components/LoadingScreen";
import StickerPeel from "@/components/sticker/StickerPeel";
import { ScrollToHash } from "@/components/ScrollToHash";
import { FriendsJoin } from "@/components/friends/FriendsJoin";
import { NextRideDate } from "@/components/friends/NextRideDate";
import { EndRide } from "@/components/friends/EndRide";
import Link from "next/link";
import { NosoLogoInline } from "@/components/brand/NosoLogo";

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
      <section id="vision" className="mx-auto max-w-5xl px-5 pb-10 pt-24 sm:pb-16 sm:pt-32">
        <p className="font-salted -rotate-3 text-2xl text-[var(--accent)] sm:text-3xl">wieso NOSO?</p>
        <h2 className="mt-4 text-[clamp(2.6rem,11vw,6.5rem)] font-black uppercase leading-[1] tracking-tighter">
          Eus nervt, dass Velochleider so tür sind und alli glich usgsehnd.
        </h2>
      </section>

      {/* 3 · Lookbook: drei Kits, Produktion, Katalog-Cover */}
      <LookbookTeaser />

      {/* 3b · zweites Statement, gleicher Stil wie oben; "NOSO" ist das Logo in Pink. Darunter Details und Lookbook */}
      <section id="statement" className="mx-auto max-w-5xl px-5 py-10 sm:py-16">
        <h2 className="text-[clamp(2.6rem,11vw,6.5rem)] font-black uppercase leading-[1] tracking-tighter">
          <NosoLogoInline /> en langwilige Rennvelo-Brand bruchemer nöd.
        </h2>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/details"
            className="font-salted rounded-full bg-white/85 px-6 py-2.5 text-2xl text-black shadow-sm ring-1 ring-black/10 backdrop-blur"
          >
            Details
          </Link>
          <Link href="/lookbook" className="font-salted rounded-full bg-[var(--accent)] px-6 py-2.5 text-2xl text-black">
            Lookbook
          </Link>
        </div>
      </section>

      {/* 4 · NOSO joinen */}
      <FriendsJoin date={<NextRideDate />} />

      {/* 5 · Kalender: nächste Termine, .ics pro Termin, Abo */}
      <CalendarList />

      {/* 6 · Ende: der Velofahrer fährt durch, kommt zurück und zeigt aufs Lookbook */}
      <EndRide />
    </div>
  );
}
