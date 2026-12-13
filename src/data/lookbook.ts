/**
 * Alle NOSO-Kits fürs Lookbook (/lookbook). Reihenfolge hier = Reihenfolge auf der Seite.
 * Bilder in public/lookbook/<slug>/:
 *   flat-720.webp / flat-1200.webp      Übersicht aller Teile (Mockup)
 *   render-480.webp / render-840.webp   Produkt-Rendering, falls `render: true`
 *   photo-<n>-480.webp / -840.webp      Fotos aus dem Shooting (3:4), Anzahl = photos.length
 * PROVISORISCH: Fotos aus dem ersten Shooting (Nummern im Kontaktabzug), bis die Studio-Fotos bei Nao da sind.
 * Texte (`tagline`) sind Platzhalter: mit Tim ersetzen.
 */
import type { Piece } from "./home-kits";

export type LookbookKit = {
  slug: string;
  name: string;
  /** Alt-Texte der Shooting-Fotos, in der Reihenfolge photo-1, photo-2 … */
  photos: string[];
  render?: boolean;
  pieces: Piece[];
  tagline?: string;
};

const ALL: Piece[] = ["jersey", "gilet", "jacket", "bib"];

export const LOOKBOOK: LookbookKit[] = [
  {
    slug: "spring-leaf",
    name: "Spring Leaf",
    photos: ["Fahrer im grün-blauen NOSO Kit Spring Leaf fährt auf dem Hinterrad", "Fahrer im Spring Leaf Trikot trinkt aus der Flasche"],
    pieces: ALL,
  },
  {
    slug: "water-spider",
    name: "Water Spider",
    photos: ["Lachender Fahrer in der hellblauen Water Spider Weste mit Sternen", "Fahrer im Water Spider Kit fährt schnell am Rennvelo"],
    pieces: ALL,
  },
  {
    slug: "white-star",
    name: "White Star",
    photos: ["Fahrer im weissen White Star Kit mit Sternen an der Bib", "Rücken des weissen White Star Trikots mit blauen Sternen"],
    pieces: ALL,
  },
  {
    slug: "lake-wave",
    name: "Lake Wave",
    render: true,
    photos: ["Fahrer im Lake Wave Trikot am Rennvelo", "Dunkelblaue Lake Wave Weste mit weissem Stern"],
    pieces: ALL,
  },
  {
    slug: "black-star",
    name: "Black Star",
    render: true,
    photos: ["Fahrer im schwarzen Black Star Trikot kniet neben dem Velo", "Rücken des schwarzen Black Star Trikots mit grossem Stern"],
    pieces: ALL,
  },
  {
    slug: "pink-star",
    name: "Pink Star",
    photos: ["Fahrerin im schwarzen Pink Star Trikot mit rosa NOSO Logo", "Rosa Stern auf dem schwarzen Pink Star Trikot"],
    pieces: ALL,
  },
  {
    slug: "orange",
    name: "Orange",
    photos: ["Fahrer im orangen NOSO Trikot isst ein Gummibärchen", "Fahrer im orangen Trikot mit grossem NOSO Logo"],
    pieces: ALL,
  },
  {
    slug: "brown",
    name: "Brown",
    photos: ["Fahrerin im braunen NOSO Kit steht neben ihrem Velo", "Braunes NOSO Kit mit grossem Logo von hinten"],
    pieces: ALL,
  },
  {
    slug: "blue-white",
    name: "Blue White",
    photos: ["Fahrer in der Blue White Weste mit blauem Muster", "Weisses Trikot mit blauer Blume und NOSO Logo auf dem Rücken"],
    pieces: ALL,
  },
  {
    slug: "purple-white",
    name: "Purple White",
    photos: ["Weisses Purple White Trikot mit pinkem NOSO Logo", "Pinke Blume auf dem Purple White Trikot"],
    pieces: ALL,
  },
  {
    slug: "cube",
    name: "Cube",
    photos: ["Grün kariertes Cube Trikot mit NOSO Logo", "Detail des grünen Würfel-Musters"],
    pieces: ALL,
  },
  { slug: "bsmt-speed-suit", name: "BSMT Speed Suit", photos: [], pieces: ALL },
  { slug: "bsmt-summer-speed-suit", name: "BSMT Summer Speed Suit", photos: [], pieces: ALL },
];
