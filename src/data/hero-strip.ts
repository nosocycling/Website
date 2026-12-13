/**
 * PROVISORISCH: Fotos fürs Fotoband im Hero (Startseite).
 * Die Bilder liegen in public/hero-strip als <nr>-480.webp und <nr>-840.webp (Format 3:4).
 * Endgültiges Band: Bilder ersetzen, Liste und Alt-Texte hier anpassen.
 * Alt-Texte sind für SEO und Screenreader: kurz beschreiben, was zu sehen ist.
 */
export type StripPhoto = { file: string; alt: string };

export const HERO_STRIP: StripPhoto[] = [
  { file: "01", alt: "Velofahrer im grün-blauen NOSO Trikot trinkt aus der Bidonflasche" },
  { file: "02", alt: "Rückenansicht des weissen NOSO Trikots mit blauen Sternen" },
  { file: "03", alt: "Fahrer in der dunkelblauen NOSO Weste mit weissem Stern" },
  { file: "04", alt: "Fahrer im orangen NOSO Trikot isst ein Gummibärchen" },
  { file: "05", alt: "Fahrer im hellblauen NOSO Trikot mit Sternenmuster" },
  { file: "06", alt: "Braunes NOSO Trikot mit grossem Schriftzug von hinten" },
  { file: "07", alt: "Schwarzes NOSO Trikot mit Stern auf dem Rücken" },
  { file: "08", alt: "Fahrer im blau gemusterten NOSO Trikot steigt aufs Velo" },
  { file: "09", alt: "Weisses NOSO Trikot mit blauer Blume und Logo auf dem Rücken" },
  { file: "10", alt: "Grün kariertes NOSO Trikot mit Logo auf der Brust" },
  { file: "11", alt: "Fahrerin im schwarzen NOSO Trikot mit rosa Logo" },
  { file: "12", alt: "Blaues NOSO Trikot mit Farbverlauf von vorne" },
];
