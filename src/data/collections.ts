// PLATZHALTER: Alle Kollektionen, Produkte und Texte hier sind Beispieldaten.
// Ersetzt sie durch die echten Produkte, Renderings und Shooting-Fotos.
// Bilder kommen später nach /public/lookbook/<kollektion>/ und werden hier per Pfad eingetragen.

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export type Category = "jersey" | "bib" | "gilet" | "socks" | "cap";

export const categoryLabels: Record<Category, string> = {
  jersey: "Jersey",
  bib: "Bib",
  gilet: "Gilet",
  socks: "Socken",
  cap: "Cap",
};

export type Product = {
  id: string;
  name: string;
  category: Category;
  description: string;
  /** Farbe für den Platzhalter, bis echte Bilder da sind */
  color: string;
  /** Verfügbare Grössen */
  sizes: string[];
  /** Pfad zu einem Bild unter /public, z.B. "/lookbook/drop-01/jersey.jpg" */
  image?: string;
};

export type Collection = {
  slug: string;
  name: string;
  season: string;
  tagline: string;
  story: string;
  accent: string;
  products: Product[];
  /** Fotos aus dem Shooting, z.B. "/lookbook/drop-01/shoot-1.jpg" */
  shootPhotos: { src?: string; caption: string }[];
};

export const collections: Collection[] = [
  {
    slug: "drop-01",
    name: "Drop 01",
    season: "Frühling 2027",
    tagline: "Platzhalter: Kurzer Slogan zur Kollektion.",
    story:
      "Platzhalter: Hier steht die Geschichte hinter der Kollektion. Wo wurde geshootet, was hat euch inspiriert, für welche Rides ist sie gemacht?",
    accent: "var(--accent)",
    products: [
      { id: "d1-jersey", name: "Platzhalter Jersey", category: "jersey", description: "Platzhalter: Material, Schnitt, Details.", sizes: SIZES, color: "var(--accent)" },
      { id: "d1-bib", name: "Platzhalter Bib", category: "bib", description: "Platzhalter: Polster, Träger, Länge.", sizes: SIZES, color: "#1c1c1c" },
      { id: "d1-gilet", name: "Platzhalter Gilet", category: "gilet", description: "Platzhalter: Windschutz, Packmass.", sizes: SIZES, color: "#4a4a4a" },
      { id: "d1-socks", name: "Platzhalter Socken", category: "socks", description: "Platzhalter: Höhe, Material.", sizes: ["S/M", "L/XL"], color: "var(--accent)" },
    ],
    shootPhotos: [
      { caption: "Platzhalter: Shooting-Foto 1" },
      { caption: "Platzhalter: Shooting-Foto 2" },
      { caption: "Platzhalter: Shooting-Foto 3" },
    ],
  },
  {
    slug: "drop-02",
    name: "Drop 02",
    season: "Herbst 2027",
    tagline: "Platzhalter: Kurzer Slogan zur Kollektion.",
    story:
      "Platzhalter: Hier steht die Geschichte hinter der Kollektion. Wo wurde geshootet, was hat euch inspiriert, für welche Rides ist sie gemacht?",
    accent: "#ff5a36",
    products: [
      { id: "d2-jersey", name: "Platzhalter Jersey", category: "jersey", description: "Platzhalter: Material, Schnitt, Details.", sizes: SIZES, color: "#ff5a36" },
      { id: "d2-jersey-ls", name: "Platzhalter Longsleeve", category: "jersey", description: "Platzhalter: Material, Schnitt, Details.", sizes: SIZES, color: "#f2e8d5" },
      { id: "d2-bib", name: "Platzhalter Bib", category: "bib", description: "Platzhalter: Polster, Träger, Länge.", sizes: SIZES, color: "#2a2f3a" },
      { id: "d2-cap", name: "Platzhalter Cap", category: "cap", description: "Platzhalter: Material, Grösse.", sizes: ["One Size"], color: "#ff5a36" },
    ],
    shootPhotos: [
      { caption: "Platzhalter: Shooting-Foto 1" },
      { caption: "Platzhalter: Shooting-Foto 2" },
    ],
  },
];

export function getCollection(slug: string) {
  return collections.find((c) => c.slug === slug);
}

export const allProducts = collections.flatMap((c) =>
  c.products.map((p) => ({ ...p, collection: c.slug, collectionName: c.name })),
);

// PLATZHALTER: Status des Bestellfensters. Später kommt das aus der Datenbank.
export const orderWindow = {
  open: false,
  label: "Nächstes Bestellfenster: Platzhalter-Datum",
};
