// Alle NOSO-Designs fürs Lookbook. Reihenfolge hier = Reihenfolge auf der Webseite.
// Bilder liegen in /public/lookbook/kits/ (Mockups aus den PDFs, Renders wo vorhanden).
// Texte (tagline) sind Platzhalter: mit Tim/Mick ersetzen.

export type Design = {
  slug: string;
  name: string;
  /** Mockup (aus dem PDF) */
  image: string;
  /** Produkt-Rendering, falls vorhanden */
  render?: string;
  tagline?: string;
};

const kit = (slug: string, name: string, render = false): Design => ({
  slug,
  name,
  image: `/lookbook/kits/${slug}.jpg`,
  render: render ? `/lookbook/kits/${slug}-render.jpg` : undefined,
});

export const designs: Design[] = [
  kit("lake-wave", "Lake Wave", true),
  kit("black-star", "Black Star", true),
  kit("white-star", "White Star"),
  kit("pink-star", "Pink Star"),
  kit("spring-leaf", "Spring Leaf"),
  kit("water-spider", "Water Spider"),
  kit("bsmt-speed-suit", "BSMT Speed Suit"),
  kit("bsmt-summer-speed-suit", "BSMT Summer Speed Suit"),
  kit("blue-white", "Blue White"),
  kit("purple-white", "Purple White"),
  kit("orange", "Orange"),
  kit("brown", "Brown"),
  kit("cube", "Cube"),
];
