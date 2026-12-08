export interface VenueLogoEntry {
  src: string;
  alt: string;
  sheetHeightPx: number;
  detailHeightPx: number;
  /** Pair compact name text beside square/emblem logos that lack an obvious wordmark. */
  showNameBeside?: boolean;
}

function normalizeVenueName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const VENUE_LOGO_RULES: Array<{
  match: (norm: string) => boolean;
  entry: VenueLogoEntry;
}> = [
  {
    match: (n) => n.includes("papegoye"),
    entry: {
      src: "/ad-slides/cocoa/logo-papegoye.png",
      alt: "Papegøye",
      sheetHeightPx: 32,
      detailHeightPx: 40,
    },
  },
  {
    match: (n) => n === "kumi" || n.startsWith("kumi "),
    entry: {
      src: "/ad-slides/cocoa/logo-kumi.png",
      alt: "KUMI Oslobukta",
      sheetHeightPx: 24,
      detailHeightPx: 30,
    },
  },
  {
    match: (n) => n.includes("cocoa"),
    entry: {
      src: "/ad-slides/cocoa/logo-cocoa.png",
      alt: "Cocoa Café",
      sheetHeightPx: 48,
      detailHeightPx: 58,
    },
  },
  {
    match: (n) => n === "happis" || n.startsWith("happis "),
    entry: {
      src: "/ad-slides/cocoa/logo-happis.png",
      alt: "Happis",
      sheetHeightPx: 28,
      detailHeightPx: 36,
    },
  },
  {
    match: (n) => n.includes("amora"),
    entry: {
      src: "/ad-slides/biscoff/logo-amora.png",
      alt: "Amora Society",
      sheetHeightPx: 26,
      detailHeightPx: 32,
    },
  },
  {
    match: (n) => n.includes("smoothie zone"),
    entry: {
      src: "/ad-slides/biscoff/logo-smoothiezone.png",
      alt: "Smoothie Zone",
      sheetHeightPx: 42,
      detailHeightPx: 50,
      showNameBeside: true,
    },
  },
  {
    match: (n) => n.includes("ochaya"),
    entry: {
      src: "/ad-slides/biscoff/logo-ochaya.png",
      alt: "Ochaya - The Matcha",
      sheetHeightPx: 34,
      detailHeightPx: 42,
    },
  },
  {
    match: (n) => n.includes("hernandez"),
    entry: {
      src: "/ad-slides/biscoff/logo-hernandez.png",
      alt: "Hernandez",
      sheetHeightPx: 26,
      detailHeightPx: 32,
    },
  },
  {
    match: (n) => n.includes("banh mi cousins"),
    entry: {
      src: "/ad-slides/banh-mi/logo-cousins.png",
      alt: "Bánh Mì Cousins",
      sheetHeightPx: 44,
      detailHeightPx: 52,
      showNameBeside: true,
    },
  },
];

/** Return curated brand logo metadata when a venue has a verified transparent PNG mark. */
export function getVenueLogo(venueName: string): VenueLogoEntry | null {
  const norm = normalizeVenueName(venueName);
  if (!norm) return null;
  for (const rule of VENUE_LOGO_RULES) {
    if (rule.match(norm)) return rule.entry;
  }
  return null;
}
