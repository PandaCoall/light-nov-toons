import { outfitFit } from "@/lib/studio/wardrobe";
import { userSrc } from "@/lib/studio/userLibrary";

export type Outfit = { id: string; name: string; src: string };

/** Share of panel height a figure uses at scale 1. Leaves sky for hair and bubbles. */
export const FIGURE_PANEL_RATIO = 0.76;

export type PoseId =
  | "stand"
  | "walk"
  | "run"
  | "sit"
  | "away"
  | "point"
  | "cross"
  | "lean"
  | "wave"
  | "crouch"
  | "hips"
  | "reach"
  | "jump"
  | "kneel"
  | "cheer"
  | "read"
  | "punch"
  | "kick"
  | "guard"
  | "dodge"
  | "swing"
  | "reel"
  | "toward"
  | "lookup";
export type ShotId = "full" | "bust" | "face";
export type MoodId = "none" | "calm" | "smile" | "laugh" | "shout" | "shock" | "smirk" | "angry" | "shy" | "tearful";
export type GradeId = "natural" | "warm" | "cold" | "night" | "film";
export type AtmosphereId = "none" | "rain" | "snow" | "petals";
export type PlaceFolder = "now" | "court" | "night" | "inside";
export type CastFolder = "school" | "street" | "after" | "kids" | "family";
export type ToneId = "none" | "dots" | "lines" | "grain" | "speed";

export type CastSex = "female" | "male";
export type Character = {
  id: string;
  name: string;
  note: string;
  folder: CastFolder;
  sex: CastSex;
  /** Placed height next to the teen cast. Kids are shorter. */
  size?: number;
  outfits: Outfit[];
};

export type WeatherId = "clear" | "cloud" | "rain" | "glow";

export type Location = {
  id: string;
  name: string;
  folder: PlaceFolder;
  glowLabel: string;
  weathers: Record<WeatherId, string>;
};

export const FACES: { id: MoodId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "calm", label: "Calm" },
  { id: "smile", label: "Smile" },
  { id: "laugh", label: "Laugh" },
  { id: "shout", label: "Shout" },
  { id: "shock", label: "Shock" },
  { id: "smirk", label: "Smirk" },
  { id: "angry", label: "Angry" },
  { id: "shy", label: "Shy" },
  { id: "tearful", label: "Tearful" },
];

export const MOVES: { id: PoseId; label: string }[] = [
  { id: "walk", label: "Walk" },
  { id: "run", label: "Run" },
  { id: "sit", label: "Sit" },
  { id: "away", label: "Turn" },
];

/** Unflipped punch, guard and swing art faces screen-right, in profile. */
const FIGHT_FACES_RIGHT: Record<string, boolean> = {
  "hana-punch": true, "ren-punch": true, "mio-punch": true, "kai-punch": true, "lila-punch": true, "theo-punch": true,
  "nia-punch": true, "sol-punch": true, "jun-punch": true, "sera-punch": true, "noor-punch": true, "ivo-punch": true,
  "hana-guard": true, "ren-guard": true, "mio-guard": true, "kai-guard": true, "lila-guard": true, "theo-guard": true,
  "nia-guard": true, "sol-guard": true, "jun-guard": true, "sera-guard": true, "noor-guard": true, "ivo-guard": true,
  "hana-swing": true, "ren-swing": true, "mio-swing": true, "kai-swing": true, "lila-swing": true, "theo-swing": true,
  "nia-swing": true, "sol-swing": true, "jun-swing": true, "sera-swing": true, "noor-swing": true, "ivo-swing": true,
};

export function fightFacesRight(characterId: string, action: string) {
  return FIGHT_FACES_RIGHT[`${characterId}-${action}`] ?? true;
}

export const FIGHTS: { id: PoseId; label: string }[] = [
  { id: "punch", label: "Punch" },
  { id: "kick", label: "Kick" },
  { id: "guard", label: "Guard" },
  { id: "dodge", label: "Dodge" },
  { id: "swing", label: "Swing" },
  { id: "reel", label: "Reel" },
];

export const ACTS: { id: PoseId; label: string }[] = [
  { id: "point", label: "Point" },
  { id: "cross", label: "Cross" },
  { id: "lean", label: "Lean" },
  { id: "wave", label: "Wave" },
  { id: "crouch", label: "Crouch" },
  { id: "hips", label: "Hips" },
  { id: "reach", label: "Reach" },
  { id: "jump", label: "Jump" },
  { id: "kneel", label: "Kneel" },
  { id: "cheer", label: "Cheer" },
  { id: "read", label: "Read" },
  { id: "punch", label: "Punch" },
  { id: "kick", label: "Kick" },
  { id: "guard", label: "Guard" },
  { id: "dodge", label: "Dodge" },
  { id: "swing", label: "Swing" },
  { id: "reel", label: "Reel" },
];

export const GRADES: { id: GradeId; label: string }[] = [
  { id: "natural", label: "Natural" },
  { id: "warm", label: "Warm" },
  { id: "cold", label: "Cold" },
  { id: "night", label: "Night" },
  { id: "film", label: "Film" },
];

export const ATMOSPHERES: { id: AtmosphereId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "rain", label: "Rain" },
  { id: "snow", label: "Snow" },
  { id: "petals", label: "Petals" },
];

export const HAIR_SWATCHES: { id: string; hex: string | null; label: string }[] = [
  { id: "keep", hex: null, label: "As drawn" },
  { id: "ink", hex: "#1c1917", label: "Black" },
  { id: "brown", hex: "#6b3a2a", label: "Brown" },
  { id: "honey", hex: "#c4923a", label: "Honey" },
  { id: "rose", hex: "#d4607a", label: "Rose" },
  { id: "wine", hex: "#8d3048", label: "Wine" },
  { id: "silver", hex: "#d5d0cb", label: "Silver" },
  { id: "blue", hex: "#3d5a80", label: "Blue" },
];

export const CLOTH_SWATCHES: { id: string; hex: string | null; label: string }[] = [
  { id: "keep", hex: null, label: "As drawn" },
  { id: "ink", hex: "#1c1917", label: "Black" },
  { id: "navy", hex: "#243e73", label: "Navy" },
  { id: "forest", hex: "#2f6b4f", label: "Forest" },
  { id: "wine", hex: "#8d3048", label: "Wine" },
  { id: "rust", hex: "#b5522a", label: "Rust" },
  { id: "cream", hex: "#f0e2c8", label: "Cream" },
  { id: "lilac", hex: "#8d6b9a", label: "Lilac" },
];

export const CAST_SEXES: { id: CastSex; label: string }[] = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
];
export const CAST_FOLDERS: { id: CastFolder; label: string }[] = [
  { id: "kids", label: "Kids" },
  { id: "family", label: "Family" },
  { id: "school", label: "School" },
  { id: "street", label: "Street" },
  { id: "after", label: "After dark" },
];
export const PLACE_FOLDERS: { id: PlaceFolder; label: string }[] = [
  { id: "now", label: "Now" },
  { id: "court", label: "Court" },
  { id: "night", label: "Night" },
  { id: "inside", label: "Inside" },
];

export const TONES: { id: ToneId; label: string }[] = [
  { id: "none", label: "Clean" },
  { id: "dots", label: "Dots" },
  { id: "lines", label: "Lines" },
  { id: "grain", label: "Grain" },
  { id: "speed", label: "Motion" },
];

export const WEATHERS: { id: WeatherId; label: string }[] = [
  { id: "clear", label: "Clear" },
  { id: "cloud", label: "Cloudy" },
  { id: "rain", label: "Rain" },
  { id: "glow", label: "Late" },
];

export const CHARACTERS: Character[] = [
  {
    id: "hana",
    name: "Hana",
    note: "Short bob, amber eyes",
    folder: "school",
    sex: "female",
    outfits: [
      { id: "knit", name: "Knit", src: "/cast/hana-knit.png" },
      { id: "uniform", name: "Uniform", src: "/cast/hana-uniform.png" },
      { id: "coat", name: "Coat", src: "/cast/hana-coat.png" },
      { id: "sun", name: "Sundress", src: "/cast/hana-sun.png" },
    ],
  },
  {
    id: "ren",
    name: "Ren",
    note: "Tousled hair, gray eyes",
    folder: "street",
    sex: "male",
    outfits: [
      { id: "shirt", name: "Shirt", src: "/cast/ren-shirt.png" },
      { id: "suit", name: "Suit", src: "/cast/ren-suit.png" },
      { id: "hoodie", name: "Hoodie", src: "/cast/ren-hoodie.png" },
      { id: "denim", name: "Denim", src: "/cast/ren-denim.png" },
    ],
  },
  {
    id: "mio",
    name: "Mio",
    note: "Silver hair, violet eyes",
    folder: "street",
    sex: "female",
    outfits: [
      { id: "cardigan", name: "Cardigan", src: "/cast/mio-cardigan.png" },
      { id: "dress", name: "Black dress", src: "/cast/mio-dress.png" },
      { id: "rain", name: "Raincoat", src: "/cast/mio-rain.png" },
      { id: "blouse", name: "Blouse", src: "/cast/mio-blouse.png" },
    ],
  },
  {
    id: "kai",
    name: "Kai",
    note: "Fade, field jacket",
    folder: "street",
    sex: "male",
    outfits: [
      { id: "field", name: "Field", src: "/cast/kai-field.png" },
      { id: "track", name: "Track", src: "/cast/kai-track.png" },
      { id: "coat", name: "Overcoat", src: "/cast/kai-coat.png" },
      { id: "tee", name: "Tee", src: "/cast/kai-tee.png" },
    ],
  },
  {
    id: "lila",
    name: "Lila",
    note: "Auburn ponytail, green eyes",
    folder: "school",
    sex: "female",
    outfits: [
      { id: "blouse", name: "Blouse", src: "/cast/lila-blouse.png" },
      { id: "jumper", name: "Jumper", src: "/cast/lila-jumper.png" },
      { id: "parka", name: "Parka", src: "/cast/lila-parka.png" },
    ],
  },
  {
    id: "theo",
    name: "Theo",
    note: "Curls, round glasses",
    folder: "school",
    sex: "male",
    outfits: [
      { id: "vest", name: "Vest", src: "/cast/theo-vest.png" },
      { id: "sweater", name: "Sweater", src: "/cast/theo-sweater.png" },
      { id: "peacoat", name: "Peacoat", src: "/cast/theo-peacoat.png" },
    ],
  },
  {
    id: "nia",
    name: "Nia",
    note: "Black bob, silver streak",
    folder: "after",
    sex: "female",
    outfits: [
      { id: "bomber", name: "Bomber", src: "/cast/nia-bomber.png" },
      { id: "cardigan", name: "Cardigan", src: "/cast/nia-cardigan.png" },
    ],
  },
  {
    id: "sol",
    name: "Sol",
    note: "Sandy hair, freckles",
    folder: "after",
    sex: "male",
    outfits: [
      { id: "polo", name: "Polo", src: "/cast/sol-polo.png" },
      { id: "apron", name: "Apron", src: "/cast/sol-apron.png" },
    ],
  },
  {
    id: "jun",
    name: "Jun",
    note: "Glasses, side part",
    folder: "school",
    sex: "male",
    outfits: [
      { id: "sweater", name: "Sweater", src: "/cast/jun-sweater.png" },
      { id: "blazer", name: "Blazer", src: "/cast/jun-blazer.png" },
    ],
  },
  {
    id: "sera",
    name: "Sera",
    note: "Braids, freckles",
    folder: "school",
    sex: "female",
    outfits: [
      { id: "overalls", name: "Overalls", src: "/cast/sera-overalls.png" },
      { id: "rain", name: "Raincoat", src: "/cast/sera-rain.png" },
    ],
  },
  {
    id: "noor",
    name: "Noor",
    note: "Curls, gold hoops",
    folder: "street",
    sex: "female",
    outfits: [
      { id: "coat", name: "Coat", src: "/cast/noor-coat.png" },
      { id: "denim", name: "Denim", src: "/cast/noor-denim.png" },
    ],
  },
  {
    id: "ivo",
    name: "Ivo",
    note: "Silver crop, black jacket",
    folder: "after",
    sex: "male",
    outfits: [
      { id: "jacket", name: "Jacket", src: "/cast/ivo-jacket.png" },
      { id: "vest", name: "Vest", src: "/cast/ivo-vest.png" },
    ],
  },
  {
    id: "mimi",
    name: "Mimi",
    note: "Pigtails, about 8",
    folder: "kids",
    sex: "female",
    size: 0.72,
    outfits: [{ id: "dress", name: "Yellow dress", src: "/cast/mimi-dress.png" }],
  },
  {
    id: "bea",
    name: "Bea",
    note: "Pinafore, about 9",
    folder: "kids",
    sex: "female",
    size: 0.76,
    outfits: [{ id: "pinafore", name: "Pinafore", src: "/cast/bea-pinafore.png" }],
  },
  {
    id: "nola",
    name: "Nola",
    note: "Beaded puffs, about 8",
    folder: "kids",
    sex: "female",
    size: 0.74,
    outfits: [{ id: "jumper", name: "Jumper", src: "/cast/nola-jumper.png" }],
  },
  {
    id: "otis",
    name: "Otis",
    note: "Bowl cut, about 8",
    folder: "kids",
    sex: "male",
    size: 0.74,
    outfits: [{ id: "stripes", name: "Stripes", src: "/cast/otis-stripes.png" }],
  },
  {
    id: "jem",
    name: "Jem",
    note: "Curls, about 9",
    folder: "kids",
    sex: "male",
    size: 0.78,
    outfits: [{ id: "hoodie", name: "Hoodie", src: "/cast/jem-hoodie.png" }],
  },
  {
    id: "ari",
    name: "Ari",
    note: "Knit sweater, about 7",
    folder: "kids",
    sex: "male",
    size: 0.68,
    outfits: [{ id: "knit", name: "Knit", src: "/cast/ari-knit.png" }],
  },
  {
    id: "lena",
    name: "Lena",
    note: "Mother, brown bun",
    folder: "family",
    sex: "female",
    size: 1,
    outfits: [{ id: "blouse", name: "Blouse", src: "/cast/lena-blouse.png" }],
  },
  {
    id: "marc",
    name: "Marc",
    note: "Father, grey at the temples",
    folder: "family",
    sex: "male",
    size: 1.05,
    outfits: [{ id: "shirt", name: "Shirt", src: "/cast/marc-shirt.png" }],
  },
  {
    id: "ruth",
    name: "Ruth",
    note: "Grandmother, silver bun",
    folder: "family",
    sex: "female",
    size: 0.88,
    outfits: [{ id: "cardigan", name: "Cardigan", src: "/cast/ruth-cardigan.png" }],
  },
  {
    id: "gus",
    name: "Gus",
    note: "Grandfather, white beard",
    folder: "family",
    sex: "male",
    size: 0.92,
    outfits: [{ id: "cardigan", name: "Cardigan", src: "/cast/gus-cardigan.png" }],
  },
];

function plate(src: string): Record<WeatherId, string> {
  return { clear: src, cloud: src, rain: src, glow: src };
}

export const LOCATIONS: Location[] = [
  {
    id: "rooftop",
    name: "Rooftop",
    folder: "now",
    glowLabel: "Sunset",
    weathers: {
      clear: "/scenes/rooftop-clear.jpg",
      cloud: "/scenes/rooftop-cloud.jpg",
      rain: "/scenes/rooftop-rain.jpg",
      glow: "/scenes/rooftop-sunset.jpg",
    },
  },
  {
    id: "court",
    name: "Courtyard",
    folder: "now",
    glowLabel: "Dusk",
    weathers: {
      clear: "/scenes/court-clear.jpg",
      cloud: "/scenes/court-cloud.jpg",
      rain: "/scenes/court-rain.jpg",
      glow: "/scenes/court-dusk.jpg",
    },
  },
  {
    id: "street",
    name: "Cafe street",
    folder: "now",
    glowLabel: "Night",
    weathers: {
      clear: "/scenes/street-clear.jpg",
      cloud: "/scenes/street-cloud.jpg",
      rain: "/scenes/street-rain.jpg",
      glow: "/scenes/street-night.jpg",
    },
  },
  { id: "academy", name: "Academy", folder: "court", glowLabel: "Dusk", weathers: plate("/looks/webtoon/academy.jpg") },
  { id: "palace", name: "Palace", folder: "court", glowLabel: "Moon", weathers: plate("/looks/webtoon/palace.jpg") },
  { id: "garden", name: "Garden", folder: "court", glowLabel: "Late", weathers: plate("/looks/shelf/garden.jpg") },
  { id: "ballroom", name: "Ballroom", folder: "court", glowLabel: "Lamps", weathers: plate("/looks/shelf/ballroom.jpg") },
  { id: "market", name: "Market", folder: "court", glowLabel: "Day", weathers: plate("/looks/shelf/market.jpg") },
  { id: "neon", name: "Neon roof", folder: "night", glowLabel: "Night", weathers: plate("/looks/webtoon/neon.jpg") },
  { id: "alley", name: "Alley", folder: "night", glowLabel: "Night", weathers: plate("/looks/manga/alley.jpg") },
  { id: "harbor", name: "Harbor", folder: "night", glowLabel: "Lamps", weathers: plate("/looks/shelf/harbor.jpg") },
  { id: "noir", name: "Night lane", folder: "night", glowLabel: "Night", weathers: plate("/looks/comics/noir.jpg") },
  { id: "class", name: "Classroom", folder: "inside", glowLabel: "Day", weathers: plate("/looks/manga/class.jpg") },
  { id: "library", name: "Library", folder: "inside", glowLabel: "Lamps", weathers: plate("/looks/rooms/library.jpg") },
  { id: "train", name: "Train", folder: "inside", glowLabel: "Window", weathers: plate("/looks/rooms/train.jpg") },
  { id: "platform", name: "Platform", folder: "inside", glowLabel: "Day", weathers: plate("/looks/shelf/platform.jpg") },
  { id: "cafe", name: "Cafe", folder: "inside", glowLabel: "Inside", weathers: plate("/looks/rooms/cafe.jpg") },
  { id: "office", name: "Office", folder: "inside", glowLabel: "Dusk", weathers: plate("/looks/shelf/office.jpg") },
  { id: "diner", name: "Diner", folder: "now", glowLabel: "Gold", weathers: plate("/looks/comics/diner.jpg") },
  { id: "skyline", name: "Skyline", folder: "now", glowLabel: "Day", weathers: plate("/looks/comics/skyline.jpg") },
  { id: "pier", name: "Pier", folder: "now", glowLabel: "Late", weathers: plate("/looks/rooms/pier.jpg") },
  { id: "bridge", name: "Bridge", folder: "now", glowLabel: "Dusk", weathers: plate("/looks/shelf/bridge.jpg") },
  { id: "beach", name: "Beach", folder: "now", glowLabel: "Late", weathers: plate("/looks/shelf/beach.jpg") },
  { id: "snow", name: "Snow street", folder: "now", glowLabel: "Day", weathers: plate("/looks/shelf/snow.jpg") },
  { id: "greenhouse", name: "Greenhouse", folder: "court", glowLabel: "Day", weathers: plate("/looks/shelf/greenhouse.jpg") },
  { id: "books", name: "Bookshop", folder: "inside", glowLabel: "Lamps", weathers: plate("/looks/shelf/books.jpg") },
  { id: "kitchen", name: "Kitchen", folder: "inside", glowLabel: "Morning", weathers: plate("/looks/shelf/kitchen.jpg") },
];

export function characterById(id: string) {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

const ART = "?v=sideface";

export function outfitSrc(characterId: string, outfitId: string) {
  const character = characterById(characterId);
  const src = character.outfits.find((o) => o.id === outfitId)?.src ?? character.outfits[0].src;
  return src + ART;
}

/** Crouch and sit read shorter than a full stand so the head stays the same size. */
export function poseScale(pose: PoseId) {
  if (pose === "sit" || pose === "lookup") return 0.74;
  if (pose === "crouch" || pose === "kneel") return 0.68;
  if (pose === "dodge" || pose === "reel") return 0.92;
  if (pose === "away") return 0.96;
  return 1;
}

/** Drawn face-on-pose pairs. Anything else uses the pose's own face. */
const FACE_ON_POSE = new Set<string>([
  "hana-knit-walk-smile","hana-knit-walk-laugh","hana-knit-walk-angry","hana-knit-walk-shout","hana-knit-walk-tearful",
  "hana-knit-run-smile","hana-knit-run-laugh","hana-knit-run-angry","hana-knit-run-shout","hana-knit-run-tearful",
  "hana-knit-sit-smile","hana-knit-sit-laugh","hana-knit-sit-angry","hana-knit-sit-shout","hana-knit-sit-tearful",
  "hana-knit-point-smile","hana-knit-point-laugh","hana-knit-point-angry","hana-knit-point-shout","hana-knit-point-tearful",
  "hana-knit-wave-smile","hana-knit-wave-laugh","hana-knit-wave-angry","hana-knit-wave-shout",
  "ren-shirt-walk-smile","ren-shirt-walk-laugh","ren-shirt-walk-angry","ren-shirt-walk-shout",
  "ren-shirt-point-smile","ren-shirt-point-laugh","ren-shirt-point-angry","ren-shirt-point-shout",
  "mio-cardigan-walk-smile","mio-cardigan-walk-laugh","mio-cardigan-walk-angry","mio-cardigan-walk-shout",
  "mio-cardigan-wave-smile","mio-cardigan-wave-laugh","mio-cardigan-wave-angry","mio-cardigan-wave-shout",
  "kai-field-run-smile","kai-field-run-laugh","kai-field-run-angry","kai-field-run-shout",
  "kai-field-point-smile","kai-field-point-laugh","kai-field-point-angry","kai-field-point-shout",
  "hana-knit-jump-laugh","hana-knit-jump-angry","hana-knit-kneel-shout",
  "hana-knit-crouch-smile","hana-knit-crouch-laugh","hana-knit-crouch-angry","hana-knit-crouch-shout","hana-knit-crouch-shock","hana-knit-crouch-smirk","hana-knit-crouch-shy","hana-knit-crouch-tearful",
  "hana-knit-cheer-smile","hana-knit-cheer-laugh","hana-knit-cheer-angry","hana-knit-cheer-shout","hana-knit-cheer-shock","hana-knit-cheer-smirk","hana-knit-cheer-shy","hana-knit-cheer-tearful",
  "ren-shirt-jump-laugh","ren-shirt-jump-angry","ren-shirt-kneel-shout",
  "mio-cardigan-jump-laugh","mio-cardigan-jump-angry","mio-cardigan-kneel-shout",
  "kai-field-jump-laugh","kai-field-jump-angry","kai-field-kneel-shout",
  "lila-blouse-jump-laugh","lila-blouse-jump-angry",
  "theo-vest-jump-laugh","theo-vest-jump-angry",
  "hana-sun-jump-laugh","hana-sun-jump-angry",
  "ren-denim-jump-laugh","ren-denim-jump-angry",
  "mio-blouse-jump-laugh","mio-blouse-jump-angry",
  "kai-tee-jump-laugh","kai-tee-jump-angry",
  "lila-jumper-walk-smile","lila-jumper-walk-angry","lila-jumper-jump-smile","lila-jumper-jump-angry",
  "lila-parka-walk-smile","lila-parka-walk-angry","lila-parka-jump-smile","lila-parka-jump-angry",
  "theo-sweater-walk-smile","theo-sweater-walk-angry","theo-sweater-jump-smile","theo-sweater-jump-angry",
  "theo-peacoat-walk-smile","theo-peacoat-walk-angry","theo-peacoat-jump-smile","theo-peacoat-jump-angry",
]);

const RICH = new Set(["lila-blouse", "theo-vest", "hana-sun", "ren-denim", "mio-blouse", "kai-tee"]);
const LIGHT = new Set(["lila-jumper", "lila-parka", "theo-sweater", "theo-peacoat"]);
const JUMP = new Set(["hana-knit", "ren-shirt", "mio-cardigan", "kai-field"]);
const FRESH = new Set(["nia-bomber", "nia-cardigan", "sol-polo", "sol-apron"]);
const BASIC = new Set([
  "jun-sweater", "jun-blazer",
  "sera-overalls", "sera-rain",
  "noor-coat", "noor-denim",
  "ivo-jacket", "ivo-vest",
]);
const LOOKUP = new Set([
  "mio-cardigan", "mio-blouse", "mio-dress", "mio-rain",
  "hana-knit", "hana-uniform", "hana-coat", "hana-sun",
  "lila-blouse", "nia-bomber", "nia-cardigan",
  "kai-field", "kai-track", "kai-coat", "kai-tee",
  "ren-shirt", "ren-suit", "ren-hoodie", "ren-denim",
  "sol-polo", "sol-apron", "theo-vest",
  "jun-sweater", "jun-blazer", "sera-overalls", "sera-rain",
  "noor-coat", "noor-denim", "ivo-jacket", "ivo-vest",
  "lila-jumper", "lila-parka", "theo-sweater", "theo-peacoat",
]);
const TOWARD = new Set([
  "hana-knit", "hana-uniform", "hana-coat", "hana-sun",
  "ren-shirt", "ren-suit", "ren-hoodie", "ren-denim",
  "mio-cardigan", "mio-dress", "mio-rain", "mio-blouse",
  "kai-field", "kai-track", "kai-coat", "kai-tee",
  "lila-blouse", "lila-jumper", "lila-parka",
  "theo-vest", "theo-sweater", "theo-peacoat",
  "nia-bomber", "nia-cardigan",
  "sol-polo", "sol-apron",
  "jun-sweater", "jun-blazer",
  "sera-overalls", "sera-rain",
  "noor-coat", "noor-denim",
  "ivo-jacket", "ivo-vest",
]);

export const SHOTS: { id: ShotId; label: string }[] = [
  { id: "full", label: "Full" },
  { id: "bust", label: "Bust" },
  { id: "face", label: "Face" },
];

const BURSTS = {
  blast: { label: "Impact", src: "/bursts/blast.jpg" },
  flash: { label: "Shock", src: "/bursts/flash.jpg" },
  pop: { label: "Bright", src: "/bursts/pop.jpg" },
  hush: { label: "Quiet", src: "/bursts/hush.jpg" },
  rain: { label: "Rain", src: "/bursts/rain.jpg" },
} as const;

/** Close-up plate, unless the creator chose to keep the place. */
export function closeBurst(actor: { moodId?: MoodId; shot?: ShotId; closeBg?: "burst" | "place" }) {
  if ((actor.shot ?? "full") === "full" || actor.closeBg === "place") return null;
  return burstFor(actor.moodId, actor.shot ?? "bust");
}

export function burstFor(mood: MoodId | undefined, shot: ShotId | undefined) {
  if (shot !== "bust" && shot !== "face") return null;
  const id =
    mood === "shout" || mood === "angry"
      ? "blast"
      : mood === "shock"
        ? "flash"
        : mood === "laugh" || mood === "smile"
          ? "pop"
          : mood === "tearful"
            ? "rain"
            : "hush";
  return { id, ...BURSTS[id] };
}

const CLOSE_MOODS: MoodId[] = ["calm", "smile", "laugh", "angry", "shout", "tearful", "shock", "smirk", "shy"];

const STAND_ONLY = new Set(["mimi", "bea", "nola", "otis", "jem", "ari", "lena", "marc", "ruth", "gus"]);

export function isStandOnly(characterId: string) {
  return STAND_ONLY.has(characterId);
}

export function hasClose(characterId: string) {
  return !STAND_ONLY.has(characterId);
}

export function hasLookup(characterId: string, outfitId: string) {
  const fit = outfitFit(characterId, outfitId, "lookup", "calm");
  if (fit.src) return false;
  const legacy = fit.legacyId ?? outfitId;
  return LOOKUP.has(`${characterId}-${legacy}`);
}

export function closeSrc(characterId: string, mood: MoodId = "calm") {
  const face = mood === "none" || !CLOSE_MOODS.includes(mood) ? "calm" : mood;
  return `/cast/close/${characterId}-${face}.png${ART}`;
}

export function closeFaces() {
  return FACES.filter((face) => CLOSE_MOODS.includes(face.id));
}

const KID_FACES = new Set<MoodId>(["smile", "angry", "tearful"]);
const KID_FIGHTS = new Set<PoseId>(["punch", "kick", "guard", "dodge", "swing", "reel"]);

export function facesFor(characterId: string, _outfitId: string, _pose: PoseId = "stand") {
  if (STAND_ONLY.has(characterId)) return FACES.filter((face) => face.id === "none" || face.id === "calm" || KID_FACES.has(face.id));
  return FACES;
}

export function movesFor(characterId: string, _outfitId: string) {
  if (STAND_ONLY.has(characterId)) return MOVES.filter((move) => move.id === "walk" || move.id === "sit");
  return [...MOVES, { id: "toward" as PoseId, label: "Toward" }, { id: "lookup" as PoseId, label: "Look up" }];
}

export function actsFor(characterId: string, _outfitId: string) {
  if (STAND_ONLY.has(characterId)) return FIGHTS;
  return ACTS;
}

export function poseShowsFace(characterId: string, outfitId: string, pose: PoseId, mood: MoodId) {
  if (mood === "calm" || mood === "none" || pose === "stand" || pose === "away") return true;
  const fit = outfitFit(characterId, outfitId, pose, mood);
  if (fit.src) return false;
  const legacy = fit.legacyId ?? outfitId;
  return FACE_ON_POSE.has(`${characterId}-${legacy}-${pose}-${mood}`);
}

function legacyFigure(characterId: string, outfitId: string, pose: PoseId, mood: MoodId) {
  const combo = `${characterId}-${outfitId}-${pose}-${mood}`;
  if (pose !== "stand" && mood !== "calm" && mood !== "none" && FACE_ON_POSE.has(combo)) {
    return `/cast/${combo}.png${ART}`;
  }
  if (pose === "toward" && TOWARD.has(`${characterId}-${outfitId}`)) {
    return `/cast/${characterId}-${outfitId}-toward.png${ART}`;
  }
  if (pose === "lookup" && LOOKUP.has(`${characterId}-${outfitId}`)) {
    return `/cast/${characterId}-${outfitId}-lookup.png${ART}`;
  }
  if (pose !== "stand") return `/cast/${characterId}-${outfitId}-${pose}.png${ART}`;
  if (mood !== "calm" && mood !== "none") return `/cast/${characterId}-${outfitId}-${mood}.png${ART}`;
  return outfitSrc(characterId, outfitId);
}

export function figureSrc(characterId: string, outfitId: string, pose: PoseId = "stand", mood: MoodId = "calm") {
  if (STAND_ONLY.has(characterId)) {
    const outfit = characterById(characterId).outfits.some((item) => item.id === outfitId) ? outfitId : characterById(characterId).outfits[0].id;
    if (KID_FIGHTS.has(pose)) return `/cast/${characterId}-${outfit}-${pose}.png${ART}`;
    if ((pose === "walk" || pose === "sit") && (mood === "calm" || mood === "none")) return `/cast/${characterId}-${outfit}-${pose}.png${ART}`;
    if (pose === "stand" && KID_FACES.has(mood)) return `/cast/${characterId}-${outfit}-${mood}.png${ART}`;
    return outfitSrc(characterId, outfit);
  }
  const fit = outfitFit(characterId, outfitId, pose, mood);
  if (fit.src) return fit.src;
  const legacy = fit.ok ? (fit.legacyId ?? characterById(characterId).outfits[0].id) : characterById(characterId).outfits[0].id;
  return legacyFigure(characterId, legacy, pose, mood);
}

export function gradeFilter(grade: GradeId, light: number, warmth = 0, saturation = 1) {
  const base = `brightness(${light}) saturate(${saturation}) hue-rotate(${warmth}deg)`;
  if (grade === "warm") return `${base} sepia(0.28) saturate(${Math.min(1.6, saturation + 0.15)})`;
  if (grade === "cold") return `${base} saturate(${Math.max(0.4, saturation - 0.15)}) hue-rotate(${warmth + 16}deg)`;
  if (grade === "night") return `${base} brightness(${light * 0.72}) saturate(${Math.max(0.35, saturation - 0.3)}) hue-rotate(${warmth + 196}deg)`;
  if (grade === "film") return `${base} contrast(0.92) saturate(${Math.max(0.4, saturation - 0.25)}) sepia(0.22)`;
  return base;
}

export function locationById(id: string) {
  return LOCATIONS.find((l) => l.id === id) ?? LOCATIONS[0];
}

export function sceneSrc(locationId: string, weatherId: string) {
  if (locationId.startsWith("user:")) return userSrc(locationId.slice(5)) ?? LOCATIONS[0].weathers.clear;
  const location = locationById(locationId);
  const key = (weatherId in location.weathers ? weatherId : "clear") as WeatherId;
  return location.weathers[key] + ART;
}

export function toneSrc(tone: ToneId | undefined) {
  if (!tone || tone === "none") return null;
  return `/looks/tones/${tone}.png${ART}`;
}

export function placeHasWeather(locationId: string) {
  const plates = new Set(Object.values(locationById(locationId).weathers));
  return plates.size > 1;
}
