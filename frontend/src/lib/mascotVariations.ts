export interface SavedMascotVariation {
  id:
    | "pointing-sherpa"
    | "pointing-scarf"
    | "pointing-rudolf"
    | "pointing-puffer"
    | "thinking-tee"
    | "norwegian-sweater"
    | "thinking-sweater"
    | "cable-sweater"
    | "cocoa-sweater"
    | "cocoa-hoodie"
    | "cocoa-hoodie-hat"
    | "cocoa-hoodie-hat-orange"
    | "cocoa-hoodie-hat-v2-orange"
    | "cocoa-hoodie-hat-oat"
    | "cocoa-hoodie-hat-grey"
    | "cocoa-hoodie-hat-pine"
    | "cocoa-hoodie-hat-sage"
    | "cocoa-hoodie-hat-navy"
    | "cocoa-hoodie-hat-ice"
    | "cocoa-hoodie-hat-caramel"
    | "cocoa-hoodie-hat-burgundy"
    | "cocoa-hoodie-hat-ochre";
  label: string;
  shortLabel: string;
  pose: "Pointing" | "Thinking" | "Crossed Arms" | "Warm Drinks";
  outfit: string;
  svgUrl: string;
  filename: string;
}

/**
 * Preserved standalone Smakr mascot SVG library.
 * Stored outside `blushMascotCatalog.ts` so `scripts/buildBlushCatalog.mjs`
 * never overwrites hand-authored poses, knitwear, or custom winter outfits.
 */
export const SAVED_MASCOT_VARIATIONS: readonly SavedMascotVariation[] = [
  {
    id: "pointing-sherpa",
    label: "Navy Sherpa Work Jacket",
    shortLabel: "Sherpa Pointing",
    pose: "Pointing",
    outfit: "Canonical Navy Sherpa + Warm Oat Tee",
    svgUrl: "/mascot/smakr-pick-pointing.svg",
    filename: "smakr-pick-pointing.svg",
  },
  {
    id: "pointing-scarf",
    label: "Navy Sherpa + Winter Scarf",
    shortLabel: "Sherpa + Scarf",
    pose: "Pointing",
    outfit: "Burnt Paprika Fringe Scarf over Sherpa",
    svgUrl: "/mascot/smakr-jacket-scarf.svg",
    filename: "smakr-jacket-scarf.svg",
  },
  {
    id: "pointing-rudolf",
    label: "Rudolf Sherpa + Winter Scarf",
    shortLabel: "Rudolf Pointing",
    pose: "Pointing",
    outfit: "Reindeer Antlers, Burnt Paprika Nose & Fringe Scarf",
    svgUrl: "/mascot/smakr-rudolf-pointing.svg",
    filename: "smakr-rudolf-pointing.svg",
  },
  {
    id: "pointing-puffer",
    label: "Hooded Matte Puffer Jacket",
    shortLabel: "Slate Puffer",
    pose: "Pointing",
    outfit: "Slate-Blue Baffle Puffer + Charcoal Tee",
    svgUrl: "/mascot/smakr-puffer.svg",
    filename: "smakr-puffer.svg",
  },
  {
    id: "thinking-tee",
    label: "Thinking Stance · Crewneck Tee",
    shortLabel: "Thinking Tee",
    pose: "Thinking",
    outfit: "Burnt Paprika Tee + Open-V Chin Hand",
    svgUrl: "/mascot/smakr-thinking-tee.svg",
    filename: "smakr-thinking-tee.svg",
  },
  {
    id: "norwegian-sweater",
    label: "Norwegian Wool Sweater",
    shortLabel: "Norwegian Wool",
    pose: "Crossed Arms",
    outfit: "Marius / Setesdal Knit Yoke + Wool Fuzz",
    svgUrl: "/mascot/smakr-norwegian-sweater.svg",
    filename: "smakr-norwegian-sweater.svg",
  },
  {
    id: "thinking-sweater",
    label: "Thinking · Norwegian Wool Sweater",
    shortLabel: "Thinking Wool",
    pose: "Thinking",
    outfit: "Marius / Setesdal Long-Sleeve + Chin Hand",
    svgUrl: "/mascot/smakr-thinking-sweater.svg",
    filename: "smakr-thinking-sweater.svg",
  },
  {
    id: "cable-sweater",
    label: "Chestnut Fisherman Cable Sweater",
    shortLabel: "Cable Sweater",
    pose: "Crossed Arms",
    outfit: "Roasted Chestnut Aran Cables + Dropped Shoulders",
    svgUrl: "/mascot/smakr-cable-sweater.svg",
    filename: "smakr-cable-sweater.svg",
  },
  {
    id: "cocoa-sweater",
    label: "Cozy Hot Cocoa · Norwegian Wool",
    shortLabel: "Cocoa Wool",
    pose: "Warm Drinks",
    outfit: "Marius / Setesdal Wool Sweater + Steaming Cocoa Mug",
    svgUrl: "/mascot/smakr-cocoa-sweater.svg",
    filename: "smakr-cocoa-sweater.svg",
  },
  {
    id: "cocoa-hoodie",
    label: "Cozy Hot Cocoa · Zip Hoodie",
    shortLabel: "Cocoa Hoodie",
    pose: "Warm Drinks",
    outfit: "Powder Blue Open Peeps Hoodie + Steaming Cocoa Mug",
    svgUrl: "/mascot/smakr-cocoa-hoodie.svg",
    filename: "smakr-cocoa-hoodie.svg",
  },
  {
    id: "cocoa-hoodie-hat",
    label: "Cozy Hot Cocoa · Sherpa Hat & Charcoal Hoodie",
    shortLabel: "Cocoa Sherpa Hat",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Earflap Hat, 4A Curls & Matching Zip Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat.svg",
    filename: "smakr-cocoa-hoodie-hat.svg",
  },
  {
    id: "cocoa-hoodie-hat-orange",
    label: "Sherpa Hat · Smakr Orange Hoodie",
    shortLabel: "Hat · Smakr Orange",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls, Smakr Orange Hoodie & Cream Mug",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-orange.svg",
    filename: "smakr-cocoa-hoodie-hat-orange.svg",
  },
  {
    id: "cocoa-hoodie-hat-v2-orange",
    label: "Sherpa Hat V2 · Fluted Marshmallow Cocoa & Orange Hoodie",
    shortLabel: "Hat V2 · Marshmallow",
    pose: "Warm Drinks",
    outfit: "NB3 Bouclé Sherpa Hat, 4A Curls, Fluted Marshmallow Mug & Smakr Orange Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-v2-orange.svg",
    filename: "smakr-cocoa-hoodie-hat-v2-orange.svg",
  },
  {
    id: "cocoa-hoodie-hat-oat",
    label: "Sherpa Hat · Warm Oat Cream Hoodie",
    shortLabel: "Hat · Warm Oat",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Warm Oat Cream Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-oat.svg",
    filename: "smakr-cocoa-hoodie-hat-oat.svg",
  },
  {
    id: "cocoa-hoodie-hat-grey",
    label: "Sherpa Hat · Heather Grey Hoodie",
    shortLabel: "Hat · Heather Grey",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Heather Grey Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-grey.svg",
    filename: "smakr-cocoa-hoodie-hat-grey.svg",
  },
  {
    id: "cocoa-hoodie-hat-pine",
    label: "Sherpa Hat · Nordic Pine Hoodie",
    shortLabel: "Hat · Nordic Pine",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Nordic Pine Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-pine.svg",
    filename: "smakr-cocoa-hoodie-hat-pine.svg",
  },
  {
    id: "cocoa-hoodie-hat-sage",
    label: "Sherpa Hat · Muted Sage Hoodie",
    shortLabel: "Hat · Muted Sage",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Muted Sage Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-sage.svg",
    filename: "smakr-cocoa-hoodie-hat-sage.svg",
  },
  {
    id: "cocoa-hoodie-hat-navy",
    label: "Sherpa Hat · Nordic Navy Hoodie",
    shortLabel: "Hat · Nordic Navy",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Nordic Navy Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-navy.svg",
    filename: "smakr-cocoa-hoodie-hat-navy.svg",
  },
  {
    id: "cocoa-hoodie-hat-ice",
    label: "Sherpa Hat · Winter Ice Blue Hoodie",
    shortLabel: "Hat · Ice Blue",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Winter Ice Blue Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-ice.svg",
    filename: "smakr-cocoa-hoodie-hat-ice.svg",
  },
  {
    id: "cocoa-hoodie-hat-caramel",
    label: "Sherpa Hat · Caramel Toffee Hoodie",
    shortLabel: "Hat · Caramel",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Caramel Toffee Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-caramel.svg",
    filename: "smakr-cocoa-hoodie-hat-caramel.svg",
  },
  {
    id: "cocoa-hoodie-hat-burgundy",
    label: "Sherpa Hat · Mulled Burgundy Hoodie",
    shortLabel: "Hat · Burgundy",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls, Mulled Burgundy Hoodie & Cream Mug",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-burgundy.svg",
    filename: "smakr-cocoa-hoodie-hat-burgundy.svg",
  },
  {
    id: "cocoa-hoodie-hat-ochre",
    label: "Sherpa Hat · Golden Ochre Hoodie",
    shortLabel: "Hat · Ochre",
    pose: "Warm Drinks",
    outfit: "Charcoal Sherpa Hat, 4A Curls & Golden Ochre Hoodie",
    svgUrl: "/mascot/smakr-cocoa-hoodie-hat-ochre.svg",
    filename: "smakr-cocoa-hoodie-hat-ochre.svg",
  },
] as const;
