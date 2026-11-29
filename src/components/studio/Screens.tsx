import { useMemo, useState, type ReactNode } from "react";
import { ACTS, CHARACTERS, FACES, HAIR_SWATCHES, LOCATIONS, MOVES, figureSrc, outfitSrc, sceneSrc, type CastSex, type MoodId, type PoseId } from "@/lib/studio/catalog";
import { useRecolored } from "@/lib/studio/recolor";
import { CLOTH_FILTERS, categoryLabel, defaultOutfitId, matchesClothFilter, wardrobeFor, wardrobeStats } from "@/lib/studio/wardrobe";
import { useStudio } from "@/lib/studio/store";
import { PROPS } from "@/lib/studio/props";
import { removeUserAsset, useUserLibrary, type UserAssetKind } from "@/lib/studio/userLibrary";
import { FIT_GUIDE, useFitNotices } from "@/lib/studio/assetFit";
import { commitVisibility } from "@/lib/studio/access";
import { AddOwnFile, VisibilitySwitch } from "@/components/studio/AssetAccess";
import { applyUserDrawing } from "@/lib/studio/placeUser";

function Tinted({ src, hair, className }: { src: string; hair: string | null; className?: string }) {
  const shown = useRecolored(src, hair, null);
  return <img src={shown} alt="" className={className} />;
}

const folderLabel: Record<string, string> = { school: "School", street: "Street", after: "After dark", now: "Now", court: "Court", night: "Night", inside: "Inside" };

export function HomeScreen({
  title,
  panels,
  onCreate,
  onOpen,
  onTour,
  onLibrary,
  onPublish,
  onTemplate,
}: {
  title: string;
  panels: number;
  onCreate: () => void;
  onOpen: () => void;
  onTour: () => void;
  onLibrary: () => void;
  onPublish: () => void;
  onTemplate: (locationId: string) => void;
}) {
  const templates = [
    ["class", "School Life", "A day at school"],
    ["palace", "Court", "A palace and a garden"],
    ["cafe", "Slice of life", "Rooms and streets"],
    ["garden", "Romance", "A quieter place"],
  ] as const;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee] px-5 py-4">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-display text-2xl">Home</h1>
      </div>
      <section className="relative overflow-hidden rounded-3xl border border-[#eadfd4] bg-[#fff8f3]">
        <img src={sceneSrc("rooftop", "glow")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f3] via-[#fff8f3]/90 to-transparent" />
        <div className="relative grid items-center gap-4 p-6 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-sm text-vermilion">Welcome to Light Nov Toons</p>
            <h2 className="font-display mt-1 text-4xl leading-tight">Bring your stories to life</h2>
            <p className="mt-2 max-w-xl text-sm text-ink-soft">A visual story engine. Pick ready-made people, places, poses, and faces. No drawing needed.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={onCreate} className="h-11 rounded-xl bg-vermilion px-4 text-sm font-medium text-white">Create new story</button>
              <button type="button" onClick={onTour} className="h-11 rounded-xl border border-line bg-white px-4 text-sm">Take the tour</button>
            </div>
          </div>
          <img src={figureSrc("hana", "knit", "cheer", "laugh")} alt="" className="ml-auto hidden h-52 object-contain md:block" />
        </div>
      </section>

      <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_0.8fr]">
        <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent projects</h3>
          </div>
          <button type="button" onClick={onOpen} className="mt-3 w-full rounded-2xl border border-line p-3 text-left">
            <img src={sceneSrc("rooftop", "clear")} alt="" className="h-28 w-full rounded-xl object-cover" />
            <p className="mt-2 font-medium">{title || "Untitled story"}</p>
            <p className="text-xs text-muted">{panels} panels · Saved on this device</p>
          </button>
        </section>
        <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
          <h3 className="text-sm font-medium">Continue editing</h3>
          <div className="mt-3 flex items-center gap-3">
            <img src={outfitSrc("hana", "knit")} alt="" className="h-20 w-16 object-contain" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{title || "Untitled story"}</p>
              <p className="text-xs text-muted">{panels} panels</p>
              <button type="button" onClick={onOpen} className="mt-2 h-10 rounded-xl bg-vermilion px-4 text-sm text-white">Open</button>
            </div>
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-3xl border border-[#eadfd4] bg-white p-4">
        <h3 className="text-sm font-medium">Quick start</h3>
        <div className="mt-3 grid gap-2 md:grid-cols-5">
          {(
            [
              ["1", "Choose assets", "People, places, and poses.", onLibrary],
              ["2", "Build panels", "Place them on the page.", onOpen],
              ["3", "Customise", "Hair, clothes, light, and mood.", onOpen],
              ["4", "Add dialogue", "Lines on the panel.", onOpen],
              ["5", "Publish", "Download the page.", onPublish],
            ] as [string, string, string, () => void][]
          ).map(([n, label, body, action]) => (
            <button key={String(label)} type="button" onClick={action as () => void} className="rounded-2xl bg-[#fbf7f3] p-3 text-left">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-vermilion text-xs text-white">{n}</span>
              <p className="mt-2 text-sm font-medium">{label}</p>
              <p className="mt-1 text-xs text-muted">{body}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-[#eadfd4] bg-white p-4">
        <h3 className="text-sm font-medium">Templates</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map(([id, label, body]) => (
            <button key={id} type="button" onClick={() => onTemplate(id)} className="overflow-hidden rounded-2xl border border-line text-left">
              <img src={sceneSrc(id, "clear")} alt="" className="h-24 w-full object-cover" />
              <p className="px-3 pt-2 text-sm font-medium">{label}</p>
              <p className="px-3 pb-3 text-xs text-muted">{body}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export function LibraryScreen({
  shelf,
  onShelf,
  onUse,
  onPlace,
}: {
  shelf: "characters" | "backgrounds" | "props" | "outfits" | "faces" | "poses";
  onShelf: (shelf: "characters" | "backgrounds" | "props" | "outfits" | "faces" | "poses") => void;
  onUse: (characterId: string, outfitId: string, mood: MoodId, hair: string | null, poseId?: PoseId) => void;
  onPlace: (locationId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [sex, setSex] = useState<"all" | CastSex>("all");
  const [group, setGroup] = useState("all");
  const [picked, setPicked] = useState(CHARACTERS[0].id);
  const [outfitId, setOutfitId] = useState(defaultOutfitId(CHARACTERS[0].id));
  const [clothFilter, setClothFilter] = useState<(typeof CLOTH_FILTERS)[number]>("All");
  const [mood, setMood] = useState<MoodId>("calm");
  const [hair, setHair] = useState<string | null>(null);
  const [mine, setMine] = useState<"shelf" | "yours" | "public">("shelf");
  const userAssets = useUserLibrary();
  const character = CHARACTERS.find((item) => item.id === picked) ?? CHARACTERS[0];
  const people = useMemo(
    () =>
      CHARACTERS.filter((item) => {
        if (sex !== "all" && item.sex !== sex) return false;
        if (group !== "all" && item.folder !== group) return false;
        return item.name.toLowerCase().includes(query.trim().toLowerCase());
      }),
    [query, sex, group],
  );

  function choose(id: string) {
    const next = CHARACTERS.find((item) => item.id === id);
    if (!next) return;
    setPicked(id);
    setOutfitId(defaultOutfitId(next.id));
    setMood("calm");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f7f3ee]">
      <div className="flex items-center gap-2 border-b border-[#eadfd4] px-4 py-3">
        <h1 className="font-display text-xl">Asset Library</h1>
        <span className="text-sm text-muted">/ {mine === "yours" ? "Yours" : mine === "public" ? "Public" : shelf === "faces" ? "Expressions" : shelf[0].toUpperCase() + shelf.slice(1)}</span>
        <button type="button" onClick={() => onUse(character.id, outfitId, mood, hair)} className="ml-auto h-10 rounded-xl bg-vermilion px-4 text-sm font-medium text-white">
          Use in story
        </button>
      </div>
      <div className="flex gap-1 overflow-x-auto px-4 py-2">
        {(
          [
            ["characters", "Characters"],
            ["backgrounds", "Backgrounds"],
            ["outfits", "Outfits"],
            ["faces", "Expressions"],
            ["poses", "Poses"],
            ["props", "Props"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" onClick={() => { setMine("shelf"); onShelf(id); }} className={`h-9 shrink-0 rounded-full px-3 text-sm ${mine === "shelf" && shelf === id ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>
            {label}
          </button>
        ))}
        <button type="button" onClick={() => setMine("yours")} className={`h-9 shrink-0 rounded-full px-3 text-sm ${mine === "yours" ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>
          Yours ({userAssets.filter((item) => !item.shared).length})
        </button>
        <button type="button" onClick={() => setMine("public")} className={`h-9 shrink-0 rounded-full px-3 text-sm ${mine === "public" ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>
          Public ({userAssets.filter((item) => item.shared).length})
        </button>
      </div>
      {mine === "yours" || mine === "public" ? (
        <OwnShelf mine={mine} />
      ) : null}
      {mine === "shelf" && shelf === "characters" ? (
        <div className="grid min-h-0 flex-1 gap-3 overflow-hidden px-4 pb-4 lg:grid-cols-[1fr_20rem]">
          <div className="min-h-0 overflow-y-auto rounded-3xl border border-[#eadfd4] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people" className="h-10 flex-1 rounded-xl border border-line px-3 text-sm outline-none" />
              <select value={sex} onChange={(event) => setSex(event.target.value as "all" | CastSex)} className="h-10 rounded-xl border border-line bg-white px-2 text-sm">
                <option value="all">All</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              <select value={group} onChange={(event) => setGroup(event.target.value)} className="h-10 rounded-xl border border-line bg-white px-2 text-sm">
                <option value="all">All groups</option>
                <option value="school">School</option>
                <option value="street">Street</option>
                <option value="after">After dark</option>
              </select>
            </div>
            <p className="mt-3 text-sm font-medium">Characters ({people.length})</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {people.map((item) => (
                <button key={item.id} type="button" onClick={() => choose(item.id)} className={`overflow-hidden rounded-2xl border text-left ${item.id === character.id ? "border-vermilion ring-2 ring-vermilion" : "border-line"}`}>
                  <img src={outfitSrc(item.id, item.outfits[0].id)} alt="" className="h-36 w-full bg-[#f6efe8] object-contain object-bottom" />
                  <p className="px-2 pt-1 text-sm font-medium">{item.name}</p>
                  <p className="px-2 pb-2 text-[11px] text-muted">{item.sex === "female" ? "Female" : "Male"} · {folderLabel[item.folder]}</p>
                </button>
              ))}
            </div>
          </div>
          <aside className="min-h-0 overflow-y-auto rounded-3xl border border-[#eadfd4] bg-white p-4">
            <Tinted src={figureSrc(character.id, outfitId, "stand", mood === "none" ? "calm" : mood)} hair={hair} className="mx-auto h-40 object-contain" />
            <h2 className="mt-2 text-xl font-medium">{character.name}</h2>
            <p className="text-sm text-muted">{character.note}</p>
            <p className="mt-4 text-xs font-medium text-muted">Hair colour</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {HAIR_SWATCHES.map((swatch) => (
                <button key={swatch.id} type="button" aria-label={swatch.label} onClick={() => setHair(swatch.hex)} className={`size-7 rounded-full border ${hair === swatch.hex ? "border-vermilion ring-2 ring-vermilion" : "border-line"}`} style={{ background: swatch.hex ?? "#f3eee8" }} />
              ))}
            </div>
            <p className="mt-1 text-[11px] text-muted">{HAIR_SWATCHES.find((swatch) => swatch.hex === hair)?.label ?? "As drawn"}</p>
            <p className="mt-4 text-xs font-medium text-muted">Outfit</p>
            <select value={outfitId} onChange={(event) => setOutfitId(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-line px-2 text-sm">
              {wardrobeFor(character.id).map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {categoryLabel(item.category)}</option>
              ))}
            </select>
            <p className="mt-4 text-xs font-medium text-muted">Expression</p>
            <div className="mt-2 grid grid-cols-5 gap-1">
              {FACES.map((face) => (
                <button key={face.id} type="button" onClick={() => setMood(face.id)} className={`overflow-hidden rounded-xl border ${mood === face.id ? "border-vermilion" : "border-line"}`}>
                  <Tinted src={figureSrc(character.id, outfitId, "stand", face.id === "none" ? "calm" : face.id)} hair={hair} className="h-16 w-full bg-[#f6efe8] object-contain object-top" />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => onUse(character.id, outfitId, mood, hair)} className="mt-4 h-11 w-full rounded-xl bg-vermilion text-sm font-medium text-white">
              Use in story
            </button>
          </aside>
        </div>
      ) : null}
      {mine === "shelf" && shelf === "backgrounds" ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {LOCATIONS.map((place) => (
              <button key={place.id} type="button" onClick={() => onPlace(place.id)} className="overflow-hidden rounded-2xl border border-line bg-white text-left">
                <img src={sceneSrc(place.id, "clear")} alt="" className="h-28 w-full object-cover" />
                <p className="px-2 pt-2 text-sm font-medium">{place.name}</p>
                <p className="px-2 pb-2 text-xs text-muted">{folderLabel[place.folder]}</p>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {mine === "shelf" && shelf === "outfits" ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="mb-3 flex gap-1 overflow-x-auto">
            {CLOTH_FILTERS.map((id) => (
              <button key={id} type="button" onClick={() => setClothFilter(id)} className={`h-8 shrink-0 rounded-full px-3 text-xs ${clothFilter === id ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>{id}</button>
            ))}
          </div>
          <p className="mb-2 text-xs text-muted">
            {character.name}: {wardrobeStats(character.id).reduce((sum, item) => sum + item.ready, 0)} drawn outfits can be worn. {wardrobeStats(character.id).reduce((sum, item) => sum + item.pending, 0).toLocaleString()} designs are catalogued and still awaiting artwork.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {wardrobeFor(character.id).filter((item) => matchesClothFilter(item, clothFilter)).map((item) => (
                <button key={item.id} type="button" onClick={() => onUse(character.id, item.id, mood === "none" ? "calm" : mood, hair)} className="overflow-hidden rounded-2xl border border-line bg-white text-left">
                  <img src={figureSrc(character.id, item.id, "stand", "calm")} alt="" className="h-28 w-full bg-[#f6efe8] object-contain object-bottom" />
                  <span className="block truncate px-2 py-1 text-[11px]">{character.name} · {item.name}</span>
                </button>
            ))}
          </div>
          {wardrobeFor(character.id).filter((item) => matchesClothFilter(item, clothFilter)).length === 0 ? <p className="mt-3 text-sm text-muted">{clothFilter} is not drawn for {character.name} yet.</p> : null}
        </div>
      ) : null}
      {mine === "shelf" && (shelf === "poses" || shelf === "faces") ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {CHARACTERS.flatMap((item) =>
              (shelf === "faces"
                  ? FACES.map((face) => ({ key: `${item.id}-${face.id}`, label: `${item.name} · ${face.label}`, src: figureSrc(item.id, item.outfits[0].id, "stand", face.id), use: () => onUse(item.id, item.outfits[0].id, face.id, null) }))
                  : [...MOVES, ...ACTS].map((pose) => ({ key: `${item.id}-${pose.id}`, label: `${item.name} · ${pose.label}`, src: figureSrc(item.id, item.outfits[0].id, pose.id, "calm"), use: () => onUse(item.id, item.outfits[0].id, "calm", null, pose.id) }))),
            ).map((item) => (
              <button key={item.key} type="button" onClick={item.use} className="overflow-hidden rounded-2xl border border-line bg-white text-left">
                <img src={item.src} alt="" className="h-28 w-full object-contain object-bottom" />
                <span className="block truncate px-2 py-1 text-[11px]">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {mine === "shelf" && shelf === "props" ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {PROPS.map((item) => (
              <button key={item.id} type="button" onClick={() => useStudio.getState().placeProp(item.id)} className="overflow-hidden rounded-2xl border border-line bg-white text-left">
                <img src={item.src} alt="" className="h-28 w-full bg-[#f6efe8] object-contain" />
                <span className="block truncate px-2 py-1 text-[11px]">{item.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AssetFitHelp({ kind }: { kind?: UserAssetKind }) {
  const notes = useFitNotices();
  const noteList = notes.length ? (
    <div className="mt-2 rounded-2xl border border-[#e7b6a4] bg-[#fff6f0] px-3 py-2 text-xs">
      <p className="font-medium">Not added</p>
      {notes.map((note) => (
        <p key={`${note.name}-${note.reason}`} className="mt-1">
          <span className="font-medium">{note.name}. </span>
          {note.reason}
        </p>
      ))}
    </div>
  ) : null;
  if (kind) {
    return (
      <div className="mt-1">
        <p className="text-[11px] leading-snug text-ink-soft">{FIT_GUIDE[kind].lines.join(" ")}</p>
        {noteList}
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="grid gap-2 md:grid-cols-2">
        {(Object.keys(FIT_GUIDE) as UserAssetKind[]).map((id) => (
          <div key={id} className="rounded-2xl bg-[#fbf7f3] px-3 py-2">
            <p className="text-xs font-medium">{FIT_GUIDE[id].label}</p>
            <ul className="mt-1 list-disc pl-4 text-xs text-ink-soft">
              {FIT_GUIDE[id].lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {noteList}
    </div>
  );
}

export { AssetFitHelp };

const KINDS: { id: UserAssetKind; label: string }[] = [
  { id: "character", label: "Character" },
  { id: "outfit", label: "Outfit" },
  { id: "expression", label: "Expression" },
  { id: "pose", label: "Pose" },
  { id: "background", label: "Background" },
  { id: "prop", label: "Prop" },
];

function OwnShelf({ mine }: { mine: "yours" | "public" }) {
  const userAssets = useUserLibrary();
  const items = userAssets.filter((item) => (mine === "public" ? item.shared : !item.shared));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
      <div className="rounded-3xl border border-[#eadfd4] bg-white p-4">
        {mine === "yours" ? (
          <>
            <p className="text-sm text-ink-soft">Ready-made people and places are free. If you would rather not use those characters, Creator Pro lets you upload your own and place them on any background. The server checks the plan before a file is saved. Files that do not match the shape below are still turned away.</p>
            <AssetFitHelp />
            <div className="mt-3 flex flex-wrap gap-1">
              {KINDS.map((kind) => (
                <AddOwnFile
                  key={kind.id}
                  kind={kind.id}
                  label={`Add ${kind.label}`}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full bg-ink px-3 text-xs text-white"
                />
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-soft">Drawings other creators have made public. Click one to put it on the selected panel.</p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => (
            <button key={item.id} type="button" onClick={() => applyUserDrawing(item)} className="relative overflow-hidden rounded-2xl border border-line bg-white text-left">
              <img src={item.src} alt="" className={`h-28 w-full bg-[#f6efe8] ${item.kind === "background" ? "object-cover" : "object-contain"}`} />
              <span className="block truncate px-2 pt-1 text-[11px]">{item.name}</span>
              <span className="block px-2 pb-1 text-[10px] text-muted">{item.kind}</span>
              {mine === "yours" ? (
                <span className="block px-2 pb-2">
                  <VisibilitySwitch value={item.visibility === "public" ? "public" : "private"} onChange={(next) => void commitVisibility(item.id, next)} />
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation();
                      void removeUserAsset(item.id);
                    }}
                    className="mt-1 inline-block text-[10px] text-muted underline"
                  >
                    Remove
                  </span>
                </span>
              ) : (
                <span className="block px-2 pb-2 text-[10px] text-vermilion">Public</span>
              )}
            </button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{mine === "yours" ? "Nothing of yours yet." : "Nothing is public yet."}</p>
        ) : null}
      </div>
    </div>
  );
}

export function PublishScreen({
  title,
  onTitle,
  panels,
  lines,
  busy,
  onExport,
  onEdit,
  reader,
}: {
  title: string;
  onTitle: (title: string) => void;
  panels: number;
  lines: number;
  busy: boolean;
  onExport: () => void;
  onEdit: () => void;
  reader: ReactNode;
}) {
  const [mode, setMode] = useState<"reader" | "phone" | "page">("reader");
  const [episode, setEpisode] = useState("Episode 1");
  const [summary, setSummary] = useState("");
  const [download, setDownload] = useState(true);
  const readyTitle = title.trim().length > 0;
  const readyLines = lines > 0;
  const readyPanels = panels > 0;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee] px-4 py-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Publish / Preview</h1>
          <p className="mt-1 text-sm text-ink-soft">Read the page, name it, then download it.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-[#eadfd4] bg-white p-3">
          <div className="mb-3 flex flex-wrap gap-1">
            {(
              [
                ["reader", "Web reader"],
                ["phone", "Phone"],
                ["page", "Episode page"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setMode(id)} className={`h-9 rounded-xl px-3 text-sm ${mode === id ? "bg-[#fff1ea] text-vermilion" : "text-ink-soft"}`}>
                {label}
              </button>
            ))}
            <button type="button" onClick={onEdit} className="ml-auto h-9 rounded-xl border border-line px-3 text-sm">Back to edit</button>
          </div>
          <div className={`mx-auto ${mode === "phone" ? "max-w-sm" : "max-w-3xl"}`}>
            <p className="font-display text-2xl">{title || "Untitled"}</p>
            <p className="mb-3 text-sm text-muted">{episode}</p>
            {reader}
          </div>
        </section>
        <div className="flex flex-col gap-3">
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h2 className="text-sm font-medium">Story details</h2>
            <label className="mt-3 block text-xs text-muted">
              Story title
              <input value={title} onChange={(event) => onTitle(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-line px-3 text-sm text-ink outline-none" />
            </label>
            <label className="mt-3 block text-xs text-muted">
              Episode title
              <input value={episode} onChange={(event) => setEpisode(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-line px-3 text-sm text-ink outline-none" />
            </label>
            <label className="mt-3 block text-xs text-muted">
              Summary
              <textarea value={summary} onChange={(event) => setSummary(event.target.value.slice(0, 200))} rows={3} className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm text-ink outline-none" />
              <span className="float-right">{summary.length} / 200</span>
            </label>
          </section>
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h2 className="text-sm font-medium">Export</h2>
            <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-line p-3 text-sm">
              <span>Download images</span>
              <input type="checkbox" checked={download} onChange={(event) => setDownload(event.target.checked)} />
            </label>
            <p className="mt-2 text-xs text-muted">A public share link is not ready. The download is the page on this device.</p>
          </section>
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h2 className="text-sm font-medium">Checklist</h2>
            <ul className="mt-2 space-y-1 text-sm">
              <li className={readyPanels ? "text-emerald-700" : "text-muted"}>{readyPanels ? "Panels are on the page" : "Add a panel"}</li>
              <li className={readyLines ? "text-emerald-700" : "text-muted"}>{readyLines ? "Dialogue is on the page" : "Add a line"}</li>
              <li className={readyTitle ? "text-emerald-700" : "text-muted"}>{readyTitle ? "The story has a title" : "Name the story"}</li>
            </ul>
            <button type="button" onClick={onExport} disabled={busy || !download} className="mt-4 h-11 w-full rounded-xl bg-vermilion text-sm font-medium text-white disabled:opacity-50">
              {busy ? "Saving…" : "Publish now"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
