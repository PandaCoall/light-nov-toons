import { characterById, type MoodId, type PoseId } from "@/lib/studio/catalog";
import { TARGET_PER_CATEGORY, designsFor, type PlannedDesign } from "@/lib/studio/wardrobeCatalog";

export type ClothSlot = "top" | "bottom" | "dress" | "outer" | "shoes" | "accessory" | "full";

export type WardrobeCategory =
  | "casual"
  | "formal"
  | "work"
  | "beach"
  | "seasonal"
  | "historical"
  | "traditional"
  | "fantasy"
  | "sleep"
  | "sport";

/** Every category exists. A category with no rows for a character is empty, not filled with someone else's clothes. */
export const WARDROBE_CATEGORIES: { id: WardrobeCategory; label: string }[] = [
  { id: "casual", label: "Casual" },
  { id: "formal", label: "Formal" },
  { id: "work", label: "School / Work" },
  { id: "beach", label: "Beach" },
  { id: "seasonal", label: "Seasonal" },
  { id: "historical", label: "Historical" },
  { id: "traditional", label: "Traditional" },
  { id: "fantasy", label: "Fantasy / Costume" },
  { id: "sleep", label: "Sleepwear" },
  { id: "sport", label: "Sportswear" },
];

export const CLOTH_FILTERS = ["All", ...WARDROBE_CATEGORIES.map((item) => item.label)] as const;

const POSES: PoseId[] = [
  "stand", "walk", "run", "sit", "away", "toward", "lookup",
  "point", "cross", "lean", "wave", "crouch", "hips", "reach", "jump", "kneel", "cheer", "read",
];

export type WardrobeOutfit = {
  id: string;
  characterId: string;
  name: string;
  category: WardrobeCategory;
  /** Shared design name. The drawing is still this character's own. */
  designId: string;
  era: string;
  /** File key under /cast/{characterId}-{legacyId}-pose.png */
  legacyId: string;
  slot: ClothSlot;
  supportedPoses: PoseId[];
  /** Set only when this drawing is a single verified file, not a full pose set. */
  standSrc?: string;
};

function piece(
  id: string,
  characterId: string,
  name: string,
  category: WardrobeCategory,
  designId: string,
  legacyId: string,
  slot: ClothSlot = "full",
  era = "modern",
  standSrc?: string,
  poses?: PoseId[],
): WardrobeOutfit {
  return { id, characterId, name, category, designId, era, legacyId, slot, supportedPoses: poses ?? POSES, standSrc };
}

export const WARDROBE: WardrobeOutfit[] = [
  piece("hana_casual_001", "hana", "Cardigan", "casual", "cardigan", "knit", "outer"),
  piece("hana_casual_002", "hana", "Sundress", "casual", "sundress", "sun", "dress", "summer"),
  piece("hana_work_001", "hana", "School uniform", "work", "school-uniform", "uniform"),
  piece("hana_seasonal_001", "hana", "Winter coat", "seasonal", "winter-coat", "coat", "outer", "winter"),

  piece("ren_casual_001", "ren", "Casual shirt", "casual", "casual-shirt", "shirt", "top"),
  piece("ren_casual_002", "ren", "Hoodie", "casual", "hoodie", "hoodie", "outer"),
  piece("ren_casual_003", "ren", "Jeans", "casual", "jeans", "denim", "bottom"),
  piece("ren_formal_001", "ren", "Formal suit", "formal", "formal-suit", "suit"),

  piece("mio_casual_001", "mio", "Cardigan", "casual", "cardigan", "cardigan", "outer"),
  piece("mio_casual_002", "mio", "Blouse", "casual", "blouse", "blouse", "top"),
  piece("mio_formal_001", "mio", "Evening dress", "formal", "evening-dress", "dress", "dress"),
  piece("mio_seasonal_001", "mio", "Raincoat", "seasonal", "raincoat", "rain", "outer"),

  piece("kai_casual_001", "kai", "Field jacket", "casual", "field-jacket", "field", "outer"),
  piece("kai_casual_002", "kai", "Tee", "casual", "tee", "tee", "top"),
  piece("kai_seasonal_001", "kai", "Winter coat", "seasonal", "winter-coat", "coat", "outer", "winter"),
  piece("kai_sport_001", "kai", "Track suit", "sport", "track-suit", "track"),

  piece("lila_casual_001", "lila", "Blouse", "casual", "blouse", "blouse", "top"),
  piece("lila_work_001", "lila", "School jumper", "work", "school-jumper", "jumper", "top"),
  piece("lila_seasonal_001", "lila", "Parka", "seasonal", "parka", "parka", "outer", "winter"),

  piece("theo_work_001", "theo", "Vest", "work", "vest", "vest", "top"),
  piece("theo_casual_001", "theo", "Sweater", "casual", "sweater", "sweater", "top"),
  piece("theo_formal_001", "theo", "Peacoat", "formal", "peacoat", "peacoat", "outer"),

  piece("nia_casual_001", "nia", "Red jacket", "casual", "bomber", "bomber", "outer"),
  piece("nia_casual_002", "nia", "Cardigan", "casual", "cardigan", "cardigan", "outer"),

  piece("sol_casual_001", "sol", "Polo", "casual", "polo", "polo", "top"),
  piece("sol_work_001", "sol", "Apron", "work", "apron", "apron", "accessory"),

  piece("jun_casual_001", "jun", "Sweater", "casual", "sweater", "sweater", "top"),
  piece("jun_formal_001", "jun", "Blazer", "formal", "blazer", "blazer", "outer"),

  piece("sera_casual_001", "sera", "Overalls", "casual", "overalls", "overalls"),
  piece("sera_seasonal_001", "sera", "Raincoat", "seasonal", "raincoat", "rain", "outer"),

  piece("noor_casual_001", "noor", "Jeans", "casual", "jeans", "denim", "bottom"),
  piece("noor_seasonal_001", "noor", "Winter coat", "seasonal", "winter-coat", "coat", "outer", "winter"),

  piece("ivo_casual_001", "ivo", "Black jacket", "casual", "black-jacket", "jacket", "outer"),
  piece("ivo_formal_001", "ivo", "Vest", "formal", "vest", "vest", "top"),

  piece("hana_seasonal_002", "hana", "Spring trench", "seasonal", "spring-trench", "trench", "outer", "spring", "/cast/hana-trench.png?v=batch1", ["stand"]),
  piece("ren_beach_001", "ren", "Linen beach set", "beach", "linen-beach", "beach", "full", "summer", "/cast/ren-beach.png?v=batch1", ["stand"]),
  piece("mio_seasonal_002", "mio", "Charcoal winter coat", "seasonal", "charcoal-coat", "charcoal", "outer", "winter", "/cast/mio-charcoal.png?v=batch1", ["stand"]),
  piece("kai_sport_002", "kai", "Football training kit", "sport", "football-kit", "football", "full", "modern", "/cast/kai-football.png?v=batch1", ["stand"]),
];

/** Old shared closet ids, kept so saved stories still open on the right person. */
const SHARED_TO_LEGACY: Record<string, Record<string, string>> = {
  cardigan: { hana: "knit", mio: "cardigan", nia: "cardigan" },
  "red-jacket": { nia: "bomber" },
  overalls: { sera: "overalls" },
  raincoat: { mio: "rain", sera: "rain" },
  "winter-coat": { hana: "coat", kai: "coat", noor: "coat" },
  uniform: { hana: "uniform" },
  suit: { ren: "suit" },
  "evening-dress": { mio: "dress" },
  shirt: { ren: "shirt" },
  jeans: { ren: "denim", noor: "denim" },
  sundress: { hana: "sun" },
  hoodie: { ren: "hoodie" },
  blouse: { mio: "blouse", lila: "blouse" },
  "field-jacket": { kai: "field" },
  parka: { lila: "parka" },
  vest: { theo: "vest", ivo: "vest" },
  sweater: { theo: "sweater", jun: "sweater" },
  peacoat: { theo: "peacoat" },
  polo: { sol: "polo" },
  track: { kai: "track" },
  tee: { kai: "tee" },
  jumper: { lila: "jumper" },
  blazer: { jun: "blazer" },
  apron: { sol: "apron" },
  "black-jacket": { ivo: "jacket" },
};

export function wardrobeFor(characterId: string) {
  return WARDROBE.filter((item) => item.characterId === characterId);
}

export function wardrobeById(id: string) {
  return WARDROBE.find((item) => item.id === id) ?? null;
}

export function categoryLabel(id: WardrobeCategory) {
  return WARDROBE_CATEGORIES.find((item) => item.id === id)?.label ?? id;
}

export function matchesClothFilter(item: WardrobeOutfit, filter: string) {
  if (filter === "All") return true;
  return categoryLabel(item.category) === filter;
}

export function defaultOutfitId(characterId: string) {
  const firstLegacy = characterById(characterId).outfits[0]?.id;
  return wardrobeFor(characterId).find((item) => item.legacyId === firstLegacy)?.id ?? wardrobeFor(characterId)[0]?.id ?? firstLegacy;
}

export function nextPieces(current: Partial<Record<ClothSlot, string>> | undefined, outfitId: string) {
  const piece = wardrobeById(outfitId);
  const next = { ...(current ?? {}) };
  if (!piece) return next;
  if (piece.slot === "full" || piece.slot === "dress") {
    delete next.top;
    delete next.bottom;
    delete next.outer;
    delete next.dress;
  }
  next[piece.slot] = outfitId;
  return next;
}

export type OutfitFit = {
  src: string | null;
  legacyId: string | null;
  ok: boolean;
  reason: string | null;
};

function legacyOn(characterId: string, legacyId: string): OutfitFit {
  const owned = characterById(characterId).outfits.some((item) => item.id === legacyId);
  if (!owned) {
    return { src: null, legacyId: null, ok: false, reason: `That outfit is not in ${characterById(characterId).name}'s wardrobe.` };
  }
  return { src: null, legacyId, ok: true, reason: null };
}

/** Resolve clothes for this person only. Never borrows another character's drawing. */
export function outfitFit(characterId: string, outfitId: string, pose: PoseId, _mood: MoodId = "calm"): OutfitFit {
  const piece = wardrobeById(outfitId);
  const character = characterById(characterId);
  if (piece) {
    if (piece.characterId !== characterId) {
      const owner = characterById(piece.characterId).name;
      return { src: null, legacyId: null, ok: false, reason: `${piece.name} belongs to ${owner}, not ${character.name}.` };
    }
    if (!piece.supportedPoses.includes(pose) && pose !== "stand") {
      return { src: null, legacyId: null, ok: false, reason: `${piece.name} is not drawn for this pose on ${character.name}. Showing ${character.name}'s own clothes in this pose.` };
    }
    if (piece.standSrc) {
      if (pose !== "stand") {
        return { src: null, legacyId: null, ok: false, reason: `${piece.name} is only drawn standing on ${character.name}.` };
      }
      return { src: piece.standSrc, legacyId: null, ok: true, reason: null };
    }
    return { src: null, legacyId: piece.legacyId, ok: true, reason: null };
  }
  if (character.outfits.some((item) => item.id === outfitId)) return legacyOn(characterId, outfitId);
  const shared = SHARED_TO_LEGACY[outfitId]?.[characterId];
  if (shared) return legacyOn(characterId, shared);
  if (SHARED_TO_LEGACY[outfitId]) {
    return { src: null, legacyId: null, ok: false, reason: `${outfitId.replaceAll("-", " ")} is not in ${character.name}'s wardrobe.` };
  }
  return { src: null, legacyId: null, ok: false, reason: `That outfit is not in ${character.name}'s wardrobe.` };
}

export const WARDROBE_PAGE = 12;

export function wardrobeStats(characterId: string) {
  return WARDROBE_CATEGORIES.map((category) => {
    const ready = wardrobeFor(characterId).filter((item) => item.category === category.id).length;
    return {
      id: category.id,
      label: category.label,
      target: TARGET_PER_CATEGORY,
      ready,
      pending: Math.max(0, TARGET_PER_CATEGORY - ready),
    };
  });
}

export function plannedPage(characterId: string, filterLabel: string, query: string, page: number) {
  const categories = filterLabel === "All" ? WARDROBE_CATEGORIES : WARDROBE_CATEGORIES.filter((item) => item.label === filterLabel);
  const rows: PlannedDesign[] = [];
  for (const category of categories) {
    const ready = wardrobeFor(characterId).filter((item) => item.category === category.id).length;
    rows.push(...designsFor(category.id).slice(0, Math.max(0, TARGET_PER_CATEGORY - ready)));
  }
  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((item) => `${item.name} ${item.region ?? ""} ${item.era ?? ""} ${item.occasion ?? ""}`.toLowerCase().includes(q))
    : rows;
  const start = page * WARDROBE_PAGE;
  return { total: filtered.length, items: filtered.slice(start, start + WARDROBE_PAGE) };
}
