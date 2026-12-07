import { Flipbook } from "@/components/flipbook/Flipbook";

// Test page for the 3D flipbook. Once the magazine's background video is done, the flipbook moves into the brochure.
const PAGES = Array.from({ length: 18 }, (_, i) => `/studio/posters/p${String(i + 1).padStart(2, "0")}.jpg`);

export default function FlipbookTest() {
  return (
    <main className="bg-[#c9e2dd]">
      <Flipbook pages={PAGES} className="h-[calc(100svh-6.5rem)] min-h-[520px] w-full" />
    </main>
  );
}
