export type CatalogCategory = "casual" | "formal" | "work" | "beach" | "seasonal" | "historical" | "traditional" | "fantasy" | "sleep" | "sport";

export const TARGET_PER_CATEGORY = 300;

export type PlannedDesign = {
  designId: string;
  name: string;
  category: CatalogCategory;
  subcategory: string;
  styleTags: string[];
  era?: string;
  season?: string;
  occasion?: string;
  region?: string;
  clothingPieces: string[];
  sensitivity: "everyday" | "ceremonial";
};

const cache = new Map<CatalogCategory, PlannedDesign[]>();

function fill(category: CatalogCategory, rows: Array<Omit<PlannedDesign, "designId" | "category">>) {
  const seen = new Set<string>();
  const unique = rows.filter((row) => {
    if (seen.has(row.name)) return false;
    seen.add(row.name);
    return true;
  });
  return unique.slice(0, TARGET_PER_CATEGORY).map((row, index) => ({
    ...row,
    category,
    designId: `${category}-${String(index + 1).padStart(3, "0")}`,
  }));
}

function cross(
  category: CatalogCategory,
  subcategory: string,
  styles: string[],
  pieces: string[][],
  extra: Partial<PlannedDesign> = {},
) {
  const rows: Array<Omit<PlannedDesign, "designId" | "category">> = [];
  for (const style of styles) {
    for (const pair of pieces) {
      rows.push({
        name: `${style} ${pair.join(" and ")}`,
        subcategory,
        styleTags: [style, subcategory],
        clothingPieces: pair,
        sensitivity: "everyday",
        ...extra,
      });
    }
  }
  return fill(category, rows);
}

function casual(): PlannedDesign[] {
  const styles = ["Plain", "Striped", "Washed", "Cropped", "Oversized", "Layered", "Minimal", "Preppy", "Grunge", "Coastal", "Bohemian", "Dark academia", "Cottage", "Y2K", "1970s", "1980s", "1990s", "Sporty", "Urban", "Soft"];
  const pieces = [
    ["tee", "jeans"], ["polo", "chinos"], ["button shirt", "trousers"], ["blouse", "skirt"], ["knit", "midi skirt"],
    ["cardigan", "day dress"], ["hoodie", "joggers"], ["denim jacket", "jeans"], ["bomber", "cargo trousers"], ["shirt dress", "loafers"],
    ["sundress", "cardigan"], ["varsity jacket", "jeans"], ["overshirt", "shorts"], ["turtleneck", "trousers"], ["linen shirt", "trousers"],
  ];
  return cross("casual", "everyday", styles, pieces);
}

function formal(): PlannedDesign[] {
  const styles = ["Tailored", "Evening", "Cocktail", "Gala", "Wedding guest", "Graduation", "Executive", "Reception", "Runway", "Architectural", "Regency ball", "Victorian evening", "Edwardian evening", "1920s formal", "1950s formal"];
  const pieces = [
    ["suit", "formal shirt"], ["blazer", "pencil skirt"], ["tuxedo", "bow shirt"], ["gown", "heels"], ["dinner jacket", "trousers"],
    ["business dress", "courts"], ["waistcoat", "tailored trousers"], ["jumpsuit", "heels"], ["overcoat", "suit"], ["reception dress", "wrap"],
    ["shirt", "formal trousers"], ["skirt suit", "blouse"], ["double-breasted jacket", "trousers"], ["column dress", "shawl"], ["morning coat", "trousers"],
    ["cocktail dress", "jacket"], ["three-piece suit", "tie"], ["palazzo set", "heels"], ["sheath dress", "blazer"], ["black tie separates", "shirt"],
  ];
  return cross("formal", "evening", styles, pieces, { occasion: "formal" });
}

function work(): PlannedDesign[] {
  const roles = ["School", "Academy", "Office", "Teacher", "Librarian", "Doctor", "Nurse", "Scientist", "Researcher", "Engineer", "Architect", "Chef", "Hospitality", "Mechanic", "Pilot", "Investigator", "Retail", "Artist", "Musician", "Emergency"];
  const pieces = [
    ["uniform blazer", "skirt"], ["sweater vest", "trousers"], ["cardigan", "collared shirt"], ["work coat", "trousers"], ["apron", "shirt"],
    ["lab coat", "shirt"], ["coverall", "boots"], ["scrubs", "trainers"], ["flight jacket", "shirt"], ["service waistcoat", "trousers"],
    ["blazer", "chinos"], ["smock", "trousers"], ["safety vest", "work trousers"], ["studio apron", "shirt"], ["band jacket", "trousers"],
  ];
  return cross("work", "occupation", roles, pieces, { occasion: "work" });
}

function beach(): PlannedDesign[] {
  const styles = ["Resort", "Tropical", "Linen", "Coastal", "Cruise", "Boardwalk", "Harbour", "Island", "Sunset", "Minimal summer", "Striped resort", "Soft terry", "Nautical", "Market", "Evening resort"];
  const pieces = [
    ["board shorts", "rash guard"], ["beach dress", "sandals"], ["cover-up", "swim shorts"], ["linen shirt", "lightweight trousers"], ["beach skirt", "camisole"],
    ["tropical shirt", "shorts"], ["sun shirt", "linen shorts"], ["shirt dress", "sandals"], ["knit cover-up", "shorts"], ["resort set", "sandals"],
    ["swim tunic", "sandals"], ["open shirt", "board shorts"], ["wrap skirt", "top"], ["linen suit", "sandals"], ["light trousers", "tee"],
    ["beach blazer", "shorts"], ["kaftan cover", "sandals"], ["terry shirt", "shorts"], ["sleeveless shirt", "skirt"], ["cruise dress", "sandals"],
  ];
  return cross("beach", "resort", styles, pieces, { season: "summer", occasion: "beach" });
}

function seasonal(): PlannedDesign[] {
  const seasons = [
    ["Spring", "spring", "light jacket", "floral skirt"], ["Spring", "spring", "pastel knit", "trousers"], ["Spring", "spring", "trench", "dress"],
    ["Summer", "summer", "linen set", "sandals"], ["Summer", "summer", "sundress", "cardigan"], ["Summer", "summer", "shorts", "breathable shirt"],
    ["Autumn", "autumn", "trench coat", "knit"], ["Autumn", "autumn", "scarf", "layered jacket"], ["Autumn", "autumn", "boots", "wool skirt"],
    ["Winter", "winter", "long coat", "sweater"], ["Winter", "winter", "parka", "boots"], ["Winter", "winter", "puffer", "knit"],
    ["Cold Christmas", "winter", "festive coat", "knit"], ["Hot Christmas", "summer", "festive linen set", "sandals"], ["New Year", "winter", "evening coat", "dress"],
    ["Autumn festival", "autumn", "layered jacket", "boots"], ["Spring festival", "spring", "light coat", "dress"], ["Winter holiday", "winter", "wool coat", "scarf"],
    ["Harvest", "autumn", "cardigan", "trousers"], ["Midwinter", "winter", "gloves", "long coat"],
  ] as const;
  const cuts = ["classic", "soft", "tailored", "relaxed", "layered", "minimal", "textured", "belted", "hooded", "short", "longline", "double-breasted", "quilted", "felted", "fine-knit"];
  const rows: Array<Omit<PlannedDesign, "designId" | "category">> = [];
  for (const [label, season, a, b] of seasons) {
    for (const cut of cuts) {
      rows.push({
        name: `${cut} ${label.toLowerCase()} ${a} with ${b}`,
        subcategory: label,
        styleTags: [cut, label],
        season,
        occasion: /Christmas|New Year|festival|holiday/.test(label) ? "festive" : "seasonal",
        clothingPieces: [a, b],
        sensitivity: "everyday",
      });
    }
  }
  return fill("seasonal", rows);
}

function historical(): PlannedDesign[] {
  const periods: Array<[string, string, string]> = [
    ["Ancient Greek", "ancient", "Mediterranean"], ["Ancient Roman", "ancient", "Mediterranean"], ["Ancient Egyptian", "ancient", "North Africa"],
    ["Medieval European", "medieval", "Europe"], ["Renaissance Italian", "renaissance", "Europe"], ["Tudor English", "tudor", "Europe"],
    ["Mughal court", "early modern", "South Asia"], ["Ming Chinese", "early modern", "East Asia"], ["Edo Japanese", "early modern", "East Asia"],
    ["Ottoman", "early modern", "West Asia"], ["Baroque French", "baroque", "Europe"], ["Rococo French", "rococo", "Europe"],
    ["Georgian English", "georgian", "Europe"], ["Regency English", "regency", "Europe"], ["Victorian British", "victorian", "Europe"],
    ["Edwardian British", "edwardian", "Europe"], ["1910s", "1910s", "Europe and North America"], ["1920s", "1920s", "Europe and North America"],
    ["1930s", "1930s", "Europe and North America"], ["1940s", "1940s", "Europe and North America"], ["1950s", "1950s", "Europe and North America"],
    ["1960s", "1960s", "global"], ["1970s", "1970s", "global"], ["1980s", "1980s", "global"], ["1990s", "1990s", "global"],
  ];
  const roles = ["day clothes", "formal coat", "working clothes", "travelling cloak", "court robe", "scholar robe", "riding clothes", "house clothes", "market clothes", "evening clothes", "service coat", "travelling suit"];
  const rows: Array<Omit<PlannedDesign, "designId" | "category">> = [];
  for (const [period, era, region] of periods) {
    for (const role of roles) {
      rows.push({
        name: `${period} ${role}`,
        subcategory: period,
        styleTags: [period, role],
        era,
        region,
        occasion: "historical",
        clothingPieces: [role],
        sensitivity: "everyday",
      });
    }
  }
  return fill("historical", rows);
}

function traditional(): PlannedDesign[] {
  const garments: Array<[string, string, string, "everyday" | "ceremonial"]> = [
    ["Hanbok", "Korea", "East Asia", "everyday"], ["Kimono", "Japan", "East Asia", "everyday"], ["Yukata", "Japan", "East Asia", "everyday"],
    ["Áo dài", "Vietnam", "Southeast Asia", "everyday"], ["Cheongsam", "China", "East Asia", "everyday"], ["Changshan", "China", "East Asia", "everyday"],
    ["Sari", "India", "South Asia", "everyday"], ["Salwar kameez", "India and Pakistan", "South Asia", "everyday"], ["Lehenga", "India", "South Asia", "ceremonial"],
    ["Kurta set", "South Asia", "South Asia", "everyday"], ["Sherwani", "South Asia", "South Asia", "ceremonial"], ["Kebaya", "Indonesia and Malaysia", "Southeast Asia", "everyday"],
    ["Batik shirt", "Indonesia", "Southeast Asia", "everyday"], ["Barong", "Philippines", "Southeast Asia", "ceremonial"], ["Dirndl", "Alpine Europe", "Europe", "everyday"],
    ["Kilt outfit", "Scotland", "Europe", "ceremonial"], ["Bunad", "Norway", "Europe", "ceremonial"], ["Sarafan", "Russia", "Europe", "everyday"],
    ["Dashiki", "West Africa", "Africa", "everyday"], ["Boubou", "West Africa", "Africa", "everyday"], ["Kanga wrap", "East Africa", "Africa", "everyday"],
    ["Agbada", "Nigeria", "Africa", "ceremonial"], ["Kente cloth formal", "Ghana", "Africa", "ceremonial"], ["Thobe", "Arabian Peninsula", "West Asia", "everyday"],
    ["Abaya", "Arabian Peninsula", "West Asia", "everyday"], ["Kaftan", "North Africa and West Asia", "West Asia", "everyday"], ["Chapan", "Central Asia", "Central Asia", "everyday"],
    ["Lavalava", "Polynesia", "Pacific", "everyday"], ["Huipil", "Mesoamerica", "Americas", "everyday"], ["Poncho", "Andes", "Americas", "everyday"],
  ];
  const variants = ["everyday", "festival", "formal visit", "cool-weather", "lightweight", "layered", "short jacket", "travel", "celebration", "family gathering"];
  const rows: Array<Omit<PlannedDesign, "designId" | "category">> = [];
  for (const [name, region, area, sensitivity] of garments) {
    for (const variant of variants) {
      rows.push({
        name: `${name}, ${variant}`,
        subcategory: area,
        styleTags: [name, variant],
        region,
        occasion: sensitivity === "ceremonial" || variant === "festival" || variant === "celebration" ? "ceremonial" : "heritage",
        clothingPieces: [name],
        sensitivity,
      });
    }
  }
  return fill("traditional", rows);
}

function fantasy(): PlannedDesign[] {
  const roles = ["Court", "Knight", "Mage", "Scholar", "Ranger", "Healer", "Pirate", "Gothic", "Noir detective", "Space crew", "Cyberpunk", "Steampunk", "Western", "Fairy-tale", "Post-apocalyptic"];
  const pieces = [
    ["robe", "belt"], ["coat", "boots"], ["armour coat", "trousers"], ["travel cloak", "tunic"], ["uniform jacket", "trousers"],
    ["layered vest", "shirt"], ["long coat", "gloves"], ["dress coat", "boots"], ["field cloak", "leathers"], ["formal doublet", "trousers"],
    ["hooded coat", "trousers"], ["fitted jacket", "skirt"], ["work tunic", "belt"], ["evening coat", "shirt"], ["scout jacket", "trousers"],
    ["alchemist coat", "apron"], ["captain coat", "boots"], ["city coat", "scarf"], ["temple robe", "sash"], ["explorer coat", "trousers"],
  ];
  return cross("fantasy", "story costume", roles, pieces, { occasion: "costume" });
}

function sleepwear(): PlannedDesign[] {
  const weights = ["Summer", "Winter", "Lightweight", "Brushed", "Luxury", "Travel", "Historical", "Storybook", "Hospital", "House"];
  const pieces = [
    ["pyjama set", "slippers"], ["nightshirt", "slippers"], ["nightdress", "robe"], ["robe", "lounge trousers"], ["sleep shirt", "shorts"],
    ["knit pyjamas", "socks"], ["linen sleep set", "slippers"], ["wrap robe", "nightdress"], ["lounge set", "slippers"], ["patient gown", "slippers"],
    ["travel set", "cardigan"], ["quilted robe", "pyjamas"], ["short pyjamas", "slippers"], ["long nightshirt", "socks"], ["house robe", "trousers"],
    ["flannel set", "slippers"], ["satin-look set", "robe"], ["cotton gown", "socks"], ["hooded robe", "pyjamas"], ["button sleep shirt", "trousers"],
    ["striped pyjamas", "slippers"], ["plain pyjamas", "robe"], ["oversized sleep shirt", "shorts"], ["winter gown", "robe"], ["summer slip", "robe"],
    ["two-piece lounge set", "socks"], ["collar pyjamas", "slippers"], ["wrap pyjamas", "robe"], ["thermal set", "socks"], ["soft robe", "nightdress"],
  ];
  return cross("sleep", "lounge", weights, pieces, { occasion: "home" });
}

function sport(): PlannedDesign[] {
  const sports = ["Running", "Training", "Football", "Basketball", "Tennis", "Boxing", "Martial arts", "Cycling", "Hiking", "Climbing", "Dance", "Gymnastics", "Swim training", "Winter sport", "Yoga", "Outdoor", "Track", "Court", "Studio", "Warm-up"];
  const pieces = [
    ["training shirt", "shorts"], ["track jacket", "track trousers"], ["jersey", "shorts"], ["singlet", "tights"], ["gi-style jacket", "trousers"],
    ["cycle jersey", "tights"], ["hike shirt", "trousers"], ["climb top", "trousers"], ["leotard", "warm-up jacket"], ["base layer", "shell"],
    ["court dress", "trainers"], ["swim parka", "trunks"], ["hoodie", "training trousers"], ["polo", "skirt"], ["windbreaker", "tights"],
  ];
  return cross("sport", "athletic", sports, pieces, { occasion: "sport" });
}

const builders: Record<CatalogCategory, () => PlannedDesign[]> = {
  casual, formal, work, beach, seasonal, historical, traditional, fantasy, sleep: sleepwear, sport,
};

export function designsFor(category: CatalogCategory) {
  const hit = cache.get(category);
  if (hit) return hit;
  const built = builders[category]();
  cache.set(category, built);
  return built;
}
