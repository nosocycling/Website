/**
 * Die drei Kits in der Lookbook-Section auf der Startseite, plus Preise und Fakten zur Produktion.
 * Später: 360°-Drehung pro Kit (Fotos rundherum auf einem Torso), dann hier `spin` ergänzen.
 */

export type Piece = "jersey" | "bib" | "gilet" | "jacket";

/** Preise pro Teil in CHF, gelten für alle Kits (aufsteigend). Bild: Beispiel-Foto aus public/pieces */
export const PIECES: { id: Piece; label: string; price: number; image: string; alt: string }[] = [
  { id: "jersey", label: "Trikot", price: 70, image: "/pieces/jersey.webp", alt: "NOSO Trikot von vorne" },
  { id: "gilet", label: "Weste", price: 80, image: "/pieces/gilet.webp", alt: "NOSO Weste mit blauem Muster" },
  { id: "jacket", label: "Jacke", price: 90, image: "/pieces/jacket.webp", alt: "Weisse NOSO Jacke mit Logo" },
  { id: "bib", label: "Bib", price: 100, image: "/pieces/bib.webp", alt: "Orange NOSO Bib mit grossem Logo am Bein" },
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
    alt: "Fahrer im grün-blau gemusterten NOSO Kit Spring Leaf fährt auf dem Hinterrad",
    pieces: ["jersey", "gilet", "jacket", "bib"],
  },
  {
    name: "Water Spider",
    photo: "water-spider",
    alt: "Lachender Fahrer in der hellblauen NOSO Weste mit Sternenmuster und weisser Bib",
    pieces: ["jersey", "gilet", "jacket", "bib"],
  },
  {
    name: "White Star",
    photo: "white-star",
    alt: "Fahrer im weissen NOSO Kit White Star mit blauen Sternen an der Bib fährt am Rennvelo",
    pieces: ["jersey", "gilet", "jacket", "bib"],
  },
];

/** Fakten zur Produktion, unter den Kits */
export const PRODUCTION_FACTS = [
  { big: "0", label: "Überproduktion", text: "Wir produzieren nur, was bestellt wurde. Kein Lager, kein Ausverkauf." },
  { big: "3×", label: "pro Saison", text: "Drei Bestellfenster pro Saison. Dazwischen wird genäht." },
  { big: "~3", label: "Wochen", text: "Nach dem Schluss eines Bestellfensters ist dein Kit in rund drei Wochen bei dir." },
];
