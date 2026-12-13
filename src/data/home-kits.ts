/**
 * Die drei Kits in der Lookbook-Section auf der Startseite, plus Preise und Fakten zur Produktion.
 * Später: 360°-Drehung pro Kit (Fotos rundherum auf einem Torso), dann hier `spin` ergänzen.
 */

export type Piece = "jersey" | "bib" | "gilet" | "jacket";

/** Preise pro Teil in CHF, gelten für alle Kits */
export const PIECES: { id: Piece; label: string; price: number }[] = [
  { id: "jersey", label: "Trikot", price: 70 },
  { id: "bib", label: "Bib", price: 100 },
  { id: "gilet", label: "Weste", price: 80 },
  { id: "jacket", label: "Jacke", price: 90 },
];

export type HomeKit = {
  name: string;
  /** Foto aus public/kits-teaser (<file>-480.webp / <file>-840.webp), möglichst ganzer Körper */
  photo: string;
  alt: string;
  pieces: Piece[];
};

// PROVISORISCH: Fotos aus dem ersten Shooting, bis die Studio-Fotos bei Nao gemacht sind.
export const HOME_KITS: HomeKit[] = [
  {
    name: "Spring Leaf",
    photo: "spring-leaf",
    alt: "Fahrer im grün-blau gemusterten NOSO Kit Spring Leaf fährt durch eine Kurve",
    pieces: ["jersey", "bib", "gilet", "jacket"],
  },
  {
    name: "Water Spider",
    photo: "water-spider",
    alt: "Fahrer im hellblauen NOSO Kit Water Spider fährt schnell am Rennvelo",
    pieces: ["jersey", "bib", "gilet", "jacket"],
  },
  {
    name: "Brown",
    photo: "brown",
    alt: "Fahrerin im braunen NOSO Kit steht neben einem Fahrer im hellblauen Kit, beide mit Velo",
    pieces: ["jersey", "bib", "gilet", "jacket"],
  },
];

/** Fakten zur Produktion, unter den Kits */
export const PRODUCTION_FACTS = [
  { big: "0", label: "Überproduktion", text: "Wir produzieren nur, was bestellt wurde. Kein Lager, kein Ausverkauf." },
  { big: "3×", label: "pro Saison", text: "Drei Bestellfenster pro Saison. Dazwischen wird genäht." },
  { big: "~3", label: "Wochen", text: "Nach dem Schluss eines Bestellfensters ist dein Kit in rund drei Wochen bei dir." },
];
