import { Anton, Gochi_Hand, Libre_Baskerville, Modak } from "next/font/google";

// fat, soft, blobby letters like the NOSO logo
export const modak = Modak({ weight: "400", subsets: ["latin"], display: "swap" });
// condensed headline type of old cycling magazines
export const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });
// body text
export const baskerville = Libre_Baskerville({ weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], display: "swap" });
// handwritten notes
export const gochi = Gochi_Hand({ weight: "400", subsets: ["latin"], display: "swap" });
