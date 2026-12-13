/**
 * Die drei Kits in der Lookbook-Section auf der Startseite.
 * PLATZHALTER: Preise (price: null zeigt "Preis folgt") und Beschreibungen mit Tim festlegen.
 * Fotos: dieselben wie im Hero-Fotoband (public/hero-strip), damit das Handy nichts zusätzlich lädt.
 * Später: 360°-Drehung pro Kit (Fotos rundherum auf einem Torso), dann hier `spin` ergänzen.
 */
export type HomeKit = {
  name: string;
  /** Foto aus public/hero-strip (<file>-480.webp / <file>-840.webp) */
  photo: string;
  alt: string;
  pieces: string[];
  /** CHF für das ganze Kit; null = noch nicht festgelegt */
  price: number | null;
  /** Farbe für kleine Akzente auf der Karte */
  tint: string;
};

export const HOME_KITS: HomeKit[] = [
  {
    name: "Spring Leaf",
    photo: "01",
    alt: "Fahrer im grün-blau gemusterten NOSO Kit Spring Leaf trinkt aus der Flasche",
    pieces: ["Trikot", "Bib", "Weste", "Jacke"],
    price: null,
    tint: "#9be15d",
  },
  {
    name: "Orange",
    photo: "04",
    alt: "Fahrer im orangen NOSO Kit mit grossem Logo auf der Brust",
    pieces: ["Trikot", "Bib", "Weste", "Jacke"],
    price: null,
    tint: "#ff5a36",
  },
  {
    name: "Water Spider",
    photo: "05",
    alt: "Fahrer im hellblauen NOSO Kit Water Spider mit Sternenmuster",
    pieces: ["Trikot", "Bib", "Weste", "Jacke"],
    price: null,
    tint: "#7fb6ff",
  },
];

/** Fakten zur Produktion, unter den Kits */
export const PRODUCTION_FACTS = [
  { big: "0", label: "Überproduktion", text: "Wir produzieren nur, was bestellt wurde. Kein Lager, kein Ausverkauf." },
  { big: "3×", label: "pro Saison", text: "Drei Bestellfenster pro Saison. Dazwischen wird genäht." },
  { big: "~3", label: "Wochen", text: "Nach dem Schluss eines Bestellfensters ist dein Kit in rund drei Wochen bei dir." },
];
