import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudRain,
  Clock,
  Download,
  Eye,
  FlipHorizontal2,
  Folder,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  MousePointer2,
  PenLine,
  PersonStanding,
  Plus,
  Redo2,
  Search,
  Send,
  Settings,
  Shirt,
  Smile,
  Swords,
  Smartphone,
  Sun,
  Trash2,
  Type,
  Undo2,
  Compass,
  UserRound,
} from "lucide-react";
import {
  ATMOSPHERES,
  CHARACTERS,
  CLOTH_SWATCHES,
  FIGURE_PANEL_RATIO,
  GRADES,
  HAIR_SWATCHES,
  LOCATIONS,
  WEATHERS,
  PLACE_FOLDERS,
  CAST_FOLDERS,
  CAST_SEXES,
  SHOTS,
  burstFor,
  closeBurst,
  TONES,
  FACES,
  FIGHTS,
  MOVES,
  ACTS,
  characterById,
  closeFaces,
  closeSrc,
  figureSrc,
  facesFor,
  hasClose,
  isStandOnly,
  actsFor,
  movesFor,
  gradeFilter,
  locationById,
  outfitSrc,
  placeHasWeather,
  poseScale,
  sceneSrc,
  toneSrc,
  type WeatherId,
  type CastFolder,
  type CastSex,
  type PlaceFolder,
  type MoodId,
  type PoseId,
} from "@/lib/studio/catalog";
import { exportProject } from "@/lib/studio/export";
import { useRecolored } from "@/lib/studio/recolor";
import { characterParts, isActionId, resolveCharacter, type ActionId, type MoveId } from "@/lib/studio/compose";
import { CLOTH_FILTERS, WARDROBE, WARDROBE_PAGE, categoryLabel, defaultOutfitId, matchesClothFilter, nextPieces, plannedPage, wardrobeById, wardrobeFor, wardrobeStats } from "@/lib/studio/wardrobe";
import { HomeScreen, LibraryScreen, PublishScreen, AssetFitHelp } from "@/components/studio/Screens";
import { useStudio, type Actor, type Bubble, type BubbleKind, type Project, type PropInstance } from "@/lib/studio/store";
import { AccountScreen, DiscoverScreen, ReaderScreen } from "@/components/studio/Community";
import { FULL_SLICE, pageLayout, type LayoutNode, type Slice } from "@/lib/studio/layout";
import { PROPS, propById } from "@/lib/studio/props";
import { removeUserAsset, useUserLibrary, userAsset, userSrc, type UserAsset, type UserAssetKind } from "@/lib/studio/userLibrary";
import { commitVisibility, openGate, refreshPublic, syncMineVisibility, useCreatorPlan } from "@/lib/studio/access";
import { AddOwnFile, AssetPaywall, VisibilitySwitch } from "@/components/studio/AssetAccess";
import { applyUserDrawing } from "@/lib/studio/placeUser";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

type Tab = "stage" | "cast";
type Dock = "under" | "beside";

const LAYOUT_KEY = "koma-edit-layout-beside";

const BUBBLE_KINDS: { id: BubbleKind; label: string }[] = [
  { id: "speech", label: "Speech" },
  { id: "thought", label: "Thought" },
  { id: "shout", label: "Shout" },
  { id: "caption", label: "Caption" },
];

export function Studio() {
  const project = useStudio((s) => s.project);
  const selection = useStudio((s) => s.selection);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>("builder");
  const [readingId, setReadingId] = useState("rooftop");
  const [shelf, setShelf] = useState<Tray>("characters");
  const [tray, setTray] = useState<Tray>("poses");
  const [right, setRight] = useState<RightTab>("scene");
  const [libOpen, setLibOpen] = useState(true);
  const [sex, setSex] = useState<"all" | CastSex>("all");
  const [clothFilter, setClothFilter] = useState<(typeof CLOTH_FILTERS)[number]>("All");
  const [outfitPage, setOutfitPage] = useState(0);
  const [outfitMode, setOutfitMode] = useState<"ready" | "planned">("ready");
  const [board, setBoard] = useState<"stack" | "phone">("stack");
  const [preview, setPreview] = useState(false);
  const userAssets = useUserLibrary();
  const plan = useCreatorPlan();
  const { user, isPending } = useCurrentUserState();
  const [tour, setTour] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<TrayItem[]>([]);
  const [historyTick, setHistoryTick] = useState(0);
  const past = useRef<Project[]>([]);
  const future = useRef<Project[]>([]);
  const applying = useRef(false);

  useEffect(() => {
    void refreshPublic();
  }, []);
  useEffect(() => {
    if (isPending || !user) return;
    void syncMineVisibility();
  }, [isPending, user?.id]);

  useEffect(() => {
    void useStudio.persist.rehydrate();
  }, []);

  useEffect(() => {
    return useStudio.subscribe((state, prev) => {
      if (!prev || state.project === prev.project) return;
      if (applying.current) {
        applying.current = false;
        return;
      }
      past.current = [...past.current.slice(-29), prev.project];
      future.current = [];
      queueMicrotask(() => setHistoryTick((tick) => tick + 1));
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        const state = useStudio.getState();
        if (state.selection.actorId) state.removeActor();
        else if (state.selection.bubbleId) state.removeBubble();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const panel = project.panels.find((item) => item.id === selection.panelId) ?? project.panels[0];
  const actor = panel?.actors.find((item) => item.id === selection.actorId) ?? null;
  const prop = panel?.props?.find((item) => item.id === selection.propId) ?? null;
  const bubble = panel?.bubbles.find((item) => item.id === selection.bubbleId) ?? null;
  const panelIndex = Math.max(0, project.panels.findIndex((item) => item.id === panel?.id));

  useEffect(() => {
    if (actor) setRight((tab) => (tab === "character" ? tab : "character"));
  }, [actor?.id]);
  useEffect(() => {
    if (bubble) setRight((tab) => (tab === "dialogue" ? tab : "dialogue"));
  }, [bubble?.id]);
  useEffect(() => {
    if (!panel || view !== "builder") return;
    document.getElementById(`frame-${panel.id}`)?.scrollIntoView({ block: "nearest" });
  }, [panel?.id, view]);

  function undo() {
    const prev = past.current[past.current.length - 1];
    if (!prev) return;
    applying.current = true;
    past.current = past.current.slice(0, -1);
    future.current = [project, ...future.current].slice(0, 30);
    setHistoryTick((tick) => tick + 1);
    useStudio.setState({ project: prev, selection: { panelId: prev.panels[0]?.id ?? null, actorId: null, bubbleId: null } });
  }
  function redo() {
    const next = future.current[0];
    if (!next) return;
    applying.current = true;
    future.current = future.current.slice(1);
    past.current = [...past.current, project].slice(-30);
    setHistoryTick((tick) => tick + 1);
    useStudio.setState({ project: next, selection: { panelId: next.panels[0]?.id ?? null, actorId: null, bubbleId: null } });
  }

  async function onExport() {
    setBusy(true);
    try {
      await exportProject(useStudio.getState().project);
    } finally {
      setBusy(false);
    }
  }

  function remember(item: TrayItem) {
    setRecent((items) => [item, ...items.filter((entry) => entry.key !== item.key)].slice(0, 16));
  }

  function openTray(next: Tray) {
    setTray(next);
    setView("builder");
    setLibOpen(true);
  }

  const people = CHARACTERS.filter((character) => sex === "all" || character.sex === sex);
  const actorCharacter = actor ? characterById(actor.characterId) : null;
  const focus = actorCharacter && (sex === "all" || actorCharacter.sex === sex) ? actorCharacter : people[0];
  const q = query.trim().toLowerCase();

  const trayItems: TrayItem[] = (() => {
    if (tray === "recent") return recent.filter((item) => item.label.toLowerCase().includes(q));
    if (tray === "characters") {
      return people
        .filter((character) => character.name.toLowerCase().includes(q))
        .slice()
        .sort((a, b) => (a.folder === "kids" ? 0 : a.folder === "family" ? 1 : 2) - (b.folder === "kids" ? 0 : b.folder === "family" ? 1 : 2))
        .map((character) => ({
          key: character.id,
          label: character.name,
          src: outfitSrc(character.id, character.outfits[0].id),
          fit: "contain" as const,
          on: actor?.characterId === character.id,
          pick: () => {
            useStudio.getState().placeActor(character.id, actor?.characterId === character.id ? actor.outfitId : defaultOutfitId(character.id));
            setRight("character");
          },
        }));
    }
    if (tray === "outfits") {
      const target = actor?.characterId ?? focus?.id ?? CHARACTERS[0].id;
      if (outfitMode === "planned") {
        return plannedPage(target, clothFilter, q, outfitPage).items.map((design) => ({
          key: design.designId,
          label: `${design.name} · awaiting artwork`,
          src: null,
          fit: "contain" as const,
          on: false,
          pick: () => {},
        }));
      }
      const ready = wardrobeFor(target).filter((outfit) => matchesClothFilter(outfit, clothFilter) && outfit.name.toLowerCase().includes(q));
      return ready.slice(outfitPage * WARDROBE_PAGE, outfitPage * WARDROBE_PAGE + WARDROBE_PAGE).map((outfit) => ({
        key: outfit.id,
        label: outfit.supportedPoses.length === 1 ? `${outfit.name} · standing only` : outfit.name,
        src: figureSrc(target, outfit.id, "stand", "calm"),
        fit: "contain" as const,
        on: actor?.characterId === target && (actor.outfitId === outfit.id || actor.outfitId === outfit.legacyId),
        pick: () => {
          if (actor?.characterId === target) useStudio.getState().patchActor({ outfitId: outfit.id, pieces: nextPieces(actor.pieces, outfit.id) });
          else {
            useStudio.getState().placeActor(target, outfit.id);
            useStudio.getState().patchActor({ pieces: nextPieces(undefined, outfit.id) });
          }
          setRight("character");
        },
      }));
    }
    if (tray === "faces" && focus) {
      const outfitId = actor?.characterId === focus.id ? actor.outfitId : focus.outfits[0].id;
      return facesFor(focus.id, outfitId).filter((face) => face.label.toLowerCase().includes(q)).map((face) => ({
        key: `${focus.id}-${face.id}`,
        label: face.label,
        src: figureSrc(focus.id, outfitId, "stand", face.id),
        fit: "contain" as const,
        on: actor?.characterId === focus.id && (actor.moodId ?? "calm") === face.id,
        pick: () => {
          if (actor?.characterId === focus.id) useStudio.getState().setMood(face.id);
          else {
            useStudio.getState().placeActor(focus.id, outfitId);
            useStudio.getState().patchActor({ moodId: face.id });
          }
          setRight("character");
        },
      }));
    }
    if (tray === "poses" && focus) {
      const outfitId = actor?.characterId === focus.id ? actor.outfitId : focus.outfits[0].id;
      const poses = [...FIGHTS, ...movesFor(focus.id, outfitId), ...actsFor(focus.id, outfitId).filter((pose) => !FIGHTS.some((fight) => fight.id === pose.id))];
      return poses.filter((pose) => pose.label.toLowerCase().includes(q)).map((pose) => ({
        key: `${focus.id}-${outfitId}-${pose.id}`,
        label: pose.label,
        src: figureSrc(focus.id, outfitId, pose.id, "calm"),
        fit: "contain" as const,
        on: actor?.characterId === focus.id && (isActionId(pose.id) ? characterParts(actor).action === pose.id : characterParts(actor).move === pose.id),
        pick: () => {
          if (actor?.characterId === focus.id) {
            if (isActionId(pose.id)) useStudio.getState().setAction(pose.id);
            else useStudio.getState().setMove(pose.id as "stand");
          } else {
            useStudio.getState().placeActor(focus.id, outfitId);
            if (isActionId(pose.id)) useStudio.getState().setAction(pose.id);
            else useStudio.getState().setMove(pose.id as "stand");
          }
          setRight("character");
        },
      }));
    }
    if (tray === "fight") {
      return people.flatMap((character) =>
        FIGHTS.filter((pose) => `${character.name} ${pose.label}`.toLowerCase().includes(q)).map((pose) => ({
          key: `${character.id}-${pose.id}`,
          label: `${character.name} · ${pose.label}`,
          src: figureSrc(character.id, character.outfits[0].id, pose.id, "calm"),
          fit: "contain" as const,
          on: actor?.characterId === character.id && characterParts(actor).action === pose.id,
          pick: () => {
            if (actor?.characterId !== character.id) useStudio.getState().placeActor(character.id, character.outfits[0].id);
            useStudio.getState().setAction(pose.id as ActionId);
            setRight("character");
          },
        })),
      );
    }
    if (tray === "backgrounds") {
      return LOCATIONS.filter((place) => place.name.toLowerCase().includes(q)).map((place) => ({
        key: place.id,
        label: place.name,
        src: sceneSrc(place.id, "clear"),
        fit: "cover" as const,
        on: panel?.locationId === place.id,
        pick: () => {
          useStudio.getState().setScene(place.id, "clear");
          setRight("scene");
        },
      }));
    }
    if (tray === "props") {
      return PROPS.filter((item) => item.name.toLowerCase().includes(q)).map((item) => ({
        key: item.id,
        label: item.name,
        src: item.src,
        fit: "contain" as const,
        on: prop?.propId === item.id,
        pick: () => {
          useStudio.getState().placeProp(item.id);
          setRight("character");
        },
      }));
    }
    return [];
  })();

  const uploadKind: UserAssetKind | null =
    tray === "characters" ? "character" :
    tray === "outfits" ? "outfit" :
    tray === "faces" ? "expression" :
    tray === "poses" || tray === "fight" ? "pose" :
    tray === "backgrounds" ? "background" :
    tray === "props" ? "prop" :
    null;
  const uploadOwner = actor?.characterId.startsWith("user:") ? actor.characterId.slice(5) : actor ? `cast:${actor.characterId}` : undefined;
  const ownedItems: TrayItem[] = uploadKind
    ? userAssets
        .filter((item) => !item.shared && item.kind === uploadKind && item.name.toLowerCase().includes(q))
        .map((item) => ({
          key: `user-${item.id}`,
          label: item.name,
          src: item.src,
          fit: uploadKind === "background" ? "cover" as const : "contain" as const,
          on: actor?.artId === item.id || prop?.propId === `user:${item.id}` || panel?.locationId === `user:${item.id}`,
          pick: () => {
            applyUserDrawing(item);
            setRight(item.kind === "background" ? "scene" : "character");
          },
          remove: () => void removeUserAsset(item.id),
          share: item.visibility === "public" ? "public" : "private",
          onShare: (next) => void commitVisibility(item.id, next),
        }))
    : [];
  const sharedItems: TrayItem[] = uploadKind
    ? userAssets
        .filter((item) => item.shared && item.kind === uploadKind && item.name.toLowerCase().includes(q))
        .map((item) => ({
          key: `shared-${item.id}`,
          label: `${item.name} · public`,
          src: item.src,
          fit: uploadKind === "background" ? "cover" as const : "contain" as const,
          on: actor?.artId === item.id || prop?.propId === `user:${item.id}` || panel?.locationId === `user:${item.id}`,
          pick: () => {
            applyUserDrawing(item);
            setRight(item.kind === "background" ? "scene" : "character");
          },
        }))
    : [];
  const shelfItems = [...ownedItems, ...sharedItems, ...trayItems];

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f6f1eb] text-ink">
      <AssetPaywall />
      <aside className="flex w-[15.5rem] shrink-0 flex-col overflow-y-auto border-r border-[#eadfd4] bg-[#fbf7f3]">
        <p className="font-display px-4 py-4 text-xl leading-tight tracking-tight">Light Nov Toons</p>
        <nav className="flex flex-col gap-0.5 px-2">
          <NavButton icon={Home} label="Home" on={view === "home"} onClick={() => setView("home")} />
          <NavButton icon={Folder} label="Projects" on={view === "projects"} onClick={() => setView("projects")} />
          <NavButton icon={PenLine} label="Story Builder" on={view === "builder" && !preview} onClick={() => { setPreview(false); setView("builder"); }} hot />
          <NavButton icon={Eye} label="Preview" on={preview} onClick={() => setPreview(true)} hot />
          <button type="button" onClick={() => { setLibOpen((open) => !open); setView("library"); setShelf("characters"); }} className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm ${view === "library" ? "bg-vermilion text-white" : "text-ink-soft"}`}>
            <Folder className="size-4" />
            <span className="flex-1 text-left">Asset Library</span>
            <ChevronDown className={`size-4 transition ${libOpen ? "" : "-rotate-90"}`} />
          </button>
          {libOpen ? (
            <div className="mb-1 ml-4 flex flex-col">
              {(
                [
                  ["characters", "Characters", UserRound],
                  ["backgrounds", "Backgrounds", ImageIcon],
                  ["props", "Props", Box],
                  ["outfits", "Outfits", Shirt],
                  ["faces", "Expressions", Smile],
                  ["poses", "Poses", PersonStanding],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setShelf(id);
                    setView("library");
                    setLibOpen(true);
                  }}
                  className={`flex h-9 items-center gap-2 rounded-lg px-3 text-sm ${view === "library" && shelf === id ? "bg-[#fff1ea] text-vermilion" : "text-ink-soft"}`}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          <NavButton icon={Send} label="Publish" on={view === "publish"} onClick={() => setView("publish")} />
          <NavButton icon={Settings} label="Settings" on={view === "settings"} onClick={() => setView("settings")} />
          <NavButton icon={Compass} label="Discover" on={view === "discover" || view === "reader"} onClick={() => setView("discover")} />
          <NavButton icon={UserRound} label="Accounts" on={view === "account"} onClick={() => setView("account")} />
        </nav>
        <div className="mt-auto p-3">
          <div className="rounded-2xl border border-[#f0d7c8] bg-[#fff6f0] p-3">
            <p className="text-sm font-medium">Quick tips</p>
            <p className="mt-1 text-xs text-ink-soft">
              {view === "publish" ? "Turn the page into a download:" : view === "discover" || view === "reader" ? "Read public stories from Light Nov Toons creators." : view === "account" ? "Manage your profile and creator account:" : view === "library" ? "Use a ready-made person:" : "Create a story in 3 steps:"}
            </p>
            <ol className="mt-2 space-y-1 text-xs text-ink-soft">
              {view === "publish" ? (
                <>
                  <li>1. Check the reader</li>
                  <li>2. Name the story</li>
                  <li>3. Publish now to download</li>
                </>
              ) : view === "discover" || view === "reader" ? (
                <>
                  <li>Original stories</li>
                  <li>Multiple genres</li>
                  <li>New episodes daily</li>
                </>
              ) : view === "account" ? (
                <>
                  <li>1. Edit your public profile and bio</li>
                  <li>2. Check your publishing insights</li>
                  <li>3. Update your plan and settings</li>
                </>
              ) : view === "library" ? (
                <>
                  <li>1. Find a person</li>
                  <li>2. Change clothes, hair, and face</li>
                  <li>3. Use in story</li>
                </>
              ) : (
                <>
                  <li>1. Add a panel</li>
                  <li>2. Place a person and a background</li>
                  <li>3. Add a line and adjust the scene</li>
                </>
              )}
            </ol>
            <button type="button" onClick={() => { setView("builder"); setTour(0); }} className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-white text-sm">
              Take the tour
            </button>
          </div>
        </div>
      </aside>

      {view === "home" ? (
        <HomeScreen
          title={project.title}
          panels={project.panels.length}
          onCreate={() => setView("builder")}
          onOpen={() => setView("builder")}
          onTour={() => { setView("builder"); setTour(0); }}
          onLibrary={() => { setShelf("characters"); setView("library"); }}
          onPublish={() => setView("publish")}
          onTemplate={(locationId) => {
            useStudio.getState().setScene(locationId, "clear");
            setView("builder");
          }}
        />
      ) : null}
      {view === "projects" ? (
        <HomeScreen
          title={project.title}
          panels={project.panels.length}
          onCreate={() => setView("builder")}
          onOpen={() => setView("builder")}
          onTour={() => { setView("builder"); setTour(0); }}
          onLibrary={() => { setShelf("characters"); setView("library"); }}
          onPublish={() => setView("publish")}
          onTemplate={(locationId) => {
            useStudio.getState().setScene(locationId, "clear");
            setView("builder");
          }}
        />
      ) : null}
      {view === "library" ? (
        <LibraryScreen
          shelf={shelf === "recent" || shelf === "fight" ? "characters" : shelf}
          onShelf={(next) => { setShelf(next); setTray(next); }}
          onPlace={(locationId) => {
            useStudio.getState().setScene(locationId, "clear");
            setView("builder");
            setRight("scene");
          }}
          onUse={(characterId, outfitId, mood, hair, poseId) => {
            useStudio.getState().placeActor(characterId, outfitId);
            const posePatch = poseId ? (isActionId(poseId) ? { actionId: poseId } : { moveId: poseId as "stand" }) : {};
            useStudio.getState().patchActor({ moodId: mood, hair, pieces: nextPieces(undefined, outfitId), ...posePatch });
            setView("builder");
            setRight("character");
          }}
        />
      ) : null}
      {view === "publish" ? (
        <PublishScreen
          title={project.title}
          onTitle={(next) => useStudio.getState().setTitle(next)}
          panels={project.panels.length}
          lines={project.panels.reduce((sum, item) => sum + item.bubbles.length, 0)}
          busy={busy}
          onExport={() => void onExport()}
          onEdit={() => setView("builder")}
          reader={
            <div className="flex flex-col gap-3">
              {project.panels.map((item, index) => (
                <PanelFrame key={item.id} panelId={item.id} index={index} reading />
              ))}
            </div>
          }
        />
      ) : null}
      {view === "settings" ? (
        <SimplePage title="Settings" body="The page is saved on this device as you work.">
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Start over? This clears the page you are making.")) useStudio.getState().reset();
            }}
            className="h-11 rounded-xl border border-line bg-white px-4 text-sm"
          >
            Start over with 3 empty panels
          </button>
        </SimplePage>
      ) : null}
      {view === "discover" ? <DiscoverScreen onCreate={() => setView("builder")} onRead={(id) => { setReadingId(id); setView("reader"); }} /> : null}
      {view === "reader" ? <ReaderScreen id={readingId} onBack={() => setView("discover")} /> : null}
      {view === "account" ? <AccountScreen onCreate={() => setView("builder")} plan={plan} onBilling={() => openGate(user ? { kind: "pro" } : { kind: "signin" })} /> : null}

      {view === "builder" ? (
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#eadfd4] bg-[#fbf7f3] px-3 py-2">
            <input
              aria-label="Story title"
              value={project.title}
              placeholder="Name this story"
              onChange={(event) => useStudio.getState().setTitle(event.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-transparent bg-white px-3 text-sm font-medium outline-none focus:border-vermilion"
            />
            <span className="hidden text-xs text-muted sm:inline">Saved on this device</span>
            <button type="button" onClick={undo} disabled={historyTick >= 0 && past.current.length === 0} className="inline-flex size-10 items-center justify-center rounded-xl border border-line bg-white disabled:opacity-40" aria-label="Undo">
              <Undo2 className="size-4" />
            </button>
            <button type="button" onClick={redo} disabled={historyTick >= 0 && future.current.length === 0} className="inline-flex size-10 items-center justify-center rounded-xl border border-line bg-white disabled:opacity-40" aria-label="Redo">
              <Redo2 className="size-4" />
            </button>
            <button type="button" onClick={() => setPreview(true)} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium">
              <Eye className="size-4" /> Preview
            </button>
            <button type="button" onClick={() => void onExport()} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-vermilion px-3 text-sm font-medium text-white disabled:opacity-60">
              <Download className="size-4" />
              {busy ? "Saving…" : "Publish / Export"}
            </button>
          </header>

          <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" aria-label="Previous panel" onClick={() => project.panels[panelIndex - 1] && useStudio.getState().selectPanel(project.panels[panelIndex - 1].id)} className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-white">
                  <ChevronLeft className="size-4" />
                </button>
                <span className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm">Panel {panelIndex + 1} / {project.panels.length}</span>
                <button type="button" aria-label="Next panel" onClick={() => project.panels[panelIndex + 1] && useStudio.getState().selectPanel(project.panels[panelIndex + 1].id)} className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-white">
                  <ChevronRight className="size-4" />
                </button>
                <div className="ml-2 flex rounded-xl border border-line bg-white p-1">
                  <button type="button" onClick={() => { setBoard("stack"); useStudio.getState().setFormat("page"); }} className={`inline-flex size-8 items-center justify-center rounded-lg ${board === "stack" && project.format === "page" ? "bg-vermilion text-white" : ""}`} aria-label="Stacked page">
                    <LayoutGrid className="size-4" />
                  </button>
                  <button type="button" onClick={() => { setBoard("phone"); useStudio.getState().setFormat("webtoon"); }} className={`inline-flex size-8 items-center justify-center rounded-lg ${board === "phone" || project.format === "webtoon" ? "bg-vermilion text-white" : ""}`} aria-label="Tall scroll">
                    <Smartphone className="size-4" />
                  </button>
                </div>
                <button type="button" onClick={() => useStudio.getState().splitPanel("v")} className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-white px-3 text-sm">
                  Split side by side
                </button>
                <button type="button" onClick={() => useStudio.getState().splitPanel("h")} className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-white px-3 text-sm">
                  Split top / bottom
                </button>
                <button type="button" onClick={() => useStudio.getState().addPanel()} className="ml-auto inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-white px-3 text-sm">
                  <Plus className="size-4" /> Add panel
                </button>
              </div>

              {tour !== null ? (
                <div className="mx-4 mb-2 flex items-center gap-3 rounded-xl border border-[#f0d7c8] bg-[#fff6f0] px-3 py-2 text-sm">
                  <p className="flex-1">{["Select a panel, then pick a background on the right.", "Choose a person in the tray, then a pose or expression.", "Open Dialogue and add a line. Drag it on the panel."][tour]}</p>
                  <button type="button" onClick={() => setTour(tour === 2 ? null : tour + 1)} className="h-9 rounded-lg bg-vermilion px-3 text-sm text-white">
                    {tour === 2 ? "Done" : "Next"}
                  </button>
                </div>
              ) : null}

              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
                <div className={`mx-auto rounded-2xl bg-white p-3 shadow-sm ${project.format === "webtoon" || board === "phone" ? "max-w-md" : "max-w-3xl"}`}>
                  <div className="mb-2 flex items-center gap-2 px-1 text-muted">
                    <MousePointer2 className="size-4" />
                    <span className="text-xs">Click a panel, a person, or a line. Drag to move.</span>
                    <button type="button" onClick={() => useStudio.getState().addBubble()} className="ml-auto inline-flex items-center gap-1 text-xs text-ink">
                      <Type className="size-3.5" /> Add line
                    </button>
                  </div>
                  <FrameTree node={pageLayout(project.layout, project.panels.map((item) => item.id))} slice={FULL_SLICE} separate />
                </div>
              </div>

              <div className="shrink-0 border-t border-[#eadfd4] bg-[#fbf7f3] px-3 py-2">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      ["recent", "Recently used", Clock],
                      ["poses", "Poses", PersonStanding],
                      ["fight", "Fight", Swords],
                      ["faces", "Expressions", Smile],
                      ["outfits", "Outfits", Shirt],
                      ["characters", "Characters", UserRound],
                      ["backgrounds", "Backgrounds", ImageIcon],
                      ["props", "Props", Box],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button key={id} type="button" onClick={() => setTray(id)} className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm ${tray === id ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>
                      <Icon className="size-3.5" /> {label}
                    </button>
                  ))}
                  <AddOwnFile
                    kind={uploadKind ?? "character"}
                    label="Add yours"
                    ownerId={uploadKind && uploadKind !== "character" && uploadKind !== "background" && uploadKind !== "prop" ? uploadOwner : undefined}
                    className="ml-auto inline-flex h-9 shrink-0 items-center rounded-full bg-vermilion px-3 text-sm text-white"
                  />
                  <label className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3">
                    <Search className="size-3.5 text-muted" />
                    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets" className="w-28 bg-transparent text-sm outline-none" />
                  </label>
                </div>
                {uploadKind ? <AssetFitHelp kind={uploadKind} /> : null}
                <div className="mt-2 flex items-center gap-2 overflow-x-auto">
                  {tray === "outfits" ? (
                    CLOTH_FILTERS.map((id) => (
                      <button key={id} type="button" onClick={() => { setClothFilter(id); setOutfitPage(0); }} className={`h-7 shrink-0 rounded-full px-2 text-xs ${clothFilter === id ? "bg-vermilion text-white" : "bg-white text-ink-soft"}`}>
                        {id}
                      </button>
                    ))
                  ) : tray === "characters" || tray === "poses" || tray === "faces" || tray === "fight" ? (
                    <div className="flex rounded-full bg-white p-1 text-xs">
                      {(["all", "female", "male"] as const).map((id) => (
                        <button key={id} type="button" onClick={() => setSex(id)} className={`h-7 rounded-full px-2 ${sex === id ? "bg-vermilion text-white" : "text-ink-soft"}`}>
                          {id === "all" ? "All" : id === "female" ? "Female" : "Male"}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {focus && tray === "outfits" ? (
                    <p className="shrink-0 text-xs text-muted">
                      {focus.name}: {wardrobeStats(focus.id).reduce((sum, item) => sum + item.ready, 0).toLocaleString()} drawn · {(wardrobeStats(focus.id).reduce((sum, item) => sum + item.pending, 0)).toLocaleString()} awaiting artwork. Only drawn clothes can be worn.
                    </p>
                  ) : null}
                  {focus && (tray === "poses" || tray === "faces") ? <p className="shrink-0 text-xs text-muted">{focus.name}'s wardrobe. Clothes never change who they are.</p> : null}
                </div>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {shelfItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        item.pick();
                        if (item.src) remember(item);
                      }}
                      className={`relative w-24 shrink-0 overflow-hidden rounded-xl border bg-white text-left ${item.on ? "border-vermilion ring-2 ring-vermilion" : "border-line"}`}
                    >
                      {item.src ? (
                        <img src={item.src} alt="" className={`h-24 w-full bg-[#f6efe8] ${item.fit === "cover" ? "object-cover" : "object-contain"}`} />
                      ) : (
                        <span className="grid h-24 w-full place-items-center bg-[#f6efe8] px-1 text-center text-[11px] text-muted">Clothes</span>
                      )}
                      <span className="block truncate px-1.5 py-1 text-[11px]">{item.label}</span>
                      {item.onShare ? (
                        <span className="block px-1 pb-1">
                          <VisibilitySwitch value={item.share ?? "private"} onChange={item.onShare} />
                        </span>
                      ) : null}
                      {item.remove ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            item.remove?.();
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.stopPropagation();
                              item.remove?.();
                            }
                          }}
                          className="absolute top-1 right-1 rounded bg-white/90 px-1 text-[10px] text-ink"
                        >
                          Remove
                        </span>
                      ) : null}
                    </button>
                  ))}
                  {tray !== "props" && shelfItems.length === 0 ? <p className="py-6 text-sm text-muted">{tray === "outfits" ? `${clothFilter === "All" ? "This wardrobe" : clothFilter} is not drawn for ${focus?.name ?? "this person"} yet.` : "Nothing in this shelf yet."}</p> : null}
                </div>
                {tray === "outfits" && focus ? (
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <button type="button" onClick={() => { setOutfitMode("ready"); setOutfitPage(0); }} className={`h-7 rounded-full px-2 ${outfitMode === "ready" ? "bg-ink text-white" : "bg-white"}`}>Drawn</button>
                    <button type="button" onClick={() => { setOutfitMode("planned"); setOutfitPage(0); }} className={`h-7 rounded-full px-2 ${outfitMode === "planned" ? "bg-ink text-white" : "bg-white"}`}>Awaiting artwork</button>
                    <button type="button" disabled={outfitPage === 0} onClick={() => setOutfitPage((page) => Math.max(0, page - 1))} className="h-7 rounded-full bg-white px-2 disabled:opacity-40">Previous</button>
                    <button
                      type="button"
                      disabled={outfitMode === "planned" ? plannedPage(focus.id, clothFilter, query, outfitPage).total <= (outfitPage + 1) * WARDROBE_PAGE : wardrobeFor(focus.id).filter((item) => matchesClothFilter(item, clothFilter) && item.name.toLowerCase().includes(query.trim().toLowerCase())).length <= (outfitPage + 1) * WARDROBE_PAGE}
                      onClick={() => setOutfitPage((page) => page + 1)}
                      className="h-7 rounded-full bg-white px-2 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <aside className="flex w-[20rem] shrink-0 flex-col border-l border-[#eadfd4] bg-[#fbf7f3]">
              <div className="grid grid-cols-4 gap-1 border-b border-[#eadfd4] p-2">
                {(
                  [
                    ["scene", "Scene"],
                    ["character", "Character"],
                    ["dialogue", "Dialogue"],
                    ["style", "Style"],
                  ] as const
                ).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setRight(id)} className={`h-14 rounded-xl text-xs ${right === id ? "bg-white font-medium text-vermilion shadow-sm" : "text-ink-soft"}`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {right === "scene" && panel ? <ScenePanel panelId={panel.id} onBrowse={() => openTray("backgrounds")} /> : null}
                {right === "character" ? (
                  actor ? <FigureControls actor={actor} /> : prop ? <PropControls prop={prop} /> : <p className="text-sm text-ink-soft">Select a person or a prop, or choose one from the tray.</p>
                ) : null}
                {right === "dialogue" ? (
                  <div>
                    <button type="button" onClick={() => useStudio.getState().addBubble()} className="h-10 rounded-xl bg-vermilion px-3 text-sm text-white">Add a line</button>
                    <div className="mt-3">{bubble ? <BubbleControls bubble={bubble} /> : <p className="text-sm text-ink-soft">No line selected. Add one, then drag it.</p>}</div>
                  </div>
                ) : null}
                {right === "style" && panel ? <StylePanel /> : null}
              </div>
            </aside>
          </div>
        </div>
      ) : null}
      {preview ? (
        <div className="fixed inset-0 z-[80] flex flex-col bg-[#f6f1eb]">
          <div className="flex items-center justify-between gap-3 border-b border-[#eadfd4] bg-white px-4 py-3">
            <p className="font-display truncate text-2xl">{project.title || "Untitled"}</p>
            <p className="hidden text-sm text-muted sm:block">Preview</p>
            <button type="button" onClick={() => setPreview(false)} className="h-10 shrink-0 rounded-xl bg-ink px-3 text-sm text-white">
              Back to editor
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
            <div className={`mx-auto flex flex-col bg-white p-3 shadow-md ${project.format === "webtoon" ? "max-w-md gap-1" : "max-w-3xl gap-3"}`}>
              <FrameTree node={pageLayout(project.layout, project.panels.map((item) => item.id))} slice={FULL_SLICE} separate reading />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type View = "home" | "projects" | "builder" | "settings" | "publish" | "library" | "discover" | "account" | "reader";
type TrayItem = { key: string; label: string; src: string | null; fit: "cover" | "contain"; on: boolean; pick: () => void; remove?: () => void; share?: "private" | "public"; onShare?: (next: "private" | "public") => void };
type Tray = "recent" | "poses" | "fight" | "faces" | "outfits" | "characters" | "backgrounds" | "props";
type RightTab = "scene" | "character" | "dialogue" | "style";

function NavButton({ icon: Icon, label, on, hot, onClick }: { icon: typeof Home; label: string; on: boolean; hot?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm ${on && hot ? "bg-vermilion text-white" : on ? "bg-white text-ink" : "text-ink-soft"}`}>
      <Icon className="size-4" />
      {label}
    </button>
  );
}

function SimplePage({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <div className="min-w-0 flex-1 overflow-y-auto px-8 py-8">
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-soft">{body}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function ScenePanel({ panelId, onBrowse }: { panelId: string; onBrowse: () => void }) {
  const panel = useStudio((s) => s.project.panels.find((item) => item.id === panelId));
  if (!panel) return null;
  const location = locationById(panel.locationId);
  const customPlace = panel.locationId.startsWith("user:");
  const placeName = customPlace ? userAsset(panel.locationId.slice(5))?.name ?? "Your place" : location.name;
  const time = panel.grade === "night" ? "night" : panel.grade === "warm" || panel.weatherId === "glow" ? "sunset" : "day";
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-medium">Background</p>
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-white p-2">
          <img src={sceneSrc(panel.locationId, "clear")} alt="" className="h-12 w-16 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{placeName}</p>
            <p className="text-xs text-muted">{customPlace ? "Added by you" : PLACE_FOLDERS.find((item) => item.id === location.folder)?.label}</p>
          </div>
          <button type="button" onClick={onBrowse} className="h-9 rounded-lg border border-line px-2 text-xs">Replace</button>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">Time</p>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {(
            [
              ["day", "Day", Sun],
              ["sunset", "Sunset", Sun],
              ["night", "Night", Moon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === "day") {
                  useStudio.getState().setScene(panel.locationId, "clear");
                  useStudio.getState().setGrade("natural");
                  useStudio.getState().setAtmosphere("none");
                } else if (id === "sunset") {
                  useStudio.getState().setScene(panel.locationId, "glow");
                  useStudio.getState().setGrade("warm");
                } else {
                  useStudio.getState().setScene(panel.locationId, "glow");
                  useStudio.getState().setGrade("night");
                }
              }}
              className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl border text-sm ${time === id ? "border-vermilion bg-[#fff1ea] text-vermilion" : "border-line bg-white"}`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">Weather</p>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {(
            [
              ["clear", "Clear"],
              ["cloud", "Cloudy"],
              ["rain", "Rain"],
              ["snow", "Snow"],
            ] as const
          ).map(([id, label]) => {
            const on = id === "snow" ? panel.atmosphere === "snow" : id === "rain" ? panel.atmosphere === "rain" || panel.weatherId === "rain" : panel.atmosphere !== "snow" && panel.atmosphere !== "rain" && panel.weatherId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === "snow") useStudio.getState().setAtmosphere("snow");
                  else if (id === "rain") {
                    useStudio.getState().setAtmosphere("rain");
                    useStudio.getState().setScene(panel.locationId, "rain");
                  } else {
                    useStudio.getState().setAtmosphere("none");
                    useStudio.getState().setScene(panel.locationId, id);
                  }
                }}
                className={`h-10 rounded-xl border text-xs ${on ? "border-vermilion bg-[#fff1ea] text-vermilion" : "border-line bg-white"}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">Mood</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {(
            [
              ["warm", "Warm"],
              ["natural", "Calm"],
              ["cold", "Dramatic"],
              ["night", "Gloomy"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => useStudio.getState().setGrade(id)} className={`overflow-hidden rounded-xl border text-left ${panel.grade === id ? "border-vermilion" : "border-line"}`}>
              <img src={sceneSrc(panel.locationId, "clear")} alt="" className="h-12 w-full object-cover" style={{ filter: gradeFilter(id, 1) }} />
              <span className="block px-1 py-1 text-[11px]">{label}</span>
            </button>
          ))}
        </div>
      </div>
      <LookSliders />
    </div>
  );
}

function LookSliders() {
  const panel = useStudio((s) => s.project.panels.find((item) => item.id === s.selection.panelId));
  if (!panel) return null;
  return (
    <div>
      <p className="text-sm font-medium">Customise</p>
      <label className="mt-2 block text-xs text-muted">
        Lighting <span className="float-right">{Math.round((panel.light - 1) * 100)}</span>
        <input type="range" min={0.7} max={1.25} step={0.01} value={panel.light} onChange={(event) => useStudio.getState().setLight(Number(event.target.value))} className="mt-1 w-full accent-vermilion" />
      </label>
      <label className="mt-2 block text-xs text-muted">
        Colour tone <span className="float-right">{panel.warmth ?? 0}</span>
        <input type="range" min={-30} max={30} step={1} value={panel.warmth ?? 0} onChange={(event) => useStudio.getState().setWarmth(Number(event.target.value))} className="mt-1 w-full accent-vermilion" />
      </label>
      <label className="mt-2 block text-xs text-muted">
        Saturation <span className="float-right">{Math.round(((panel.saturation ?? 1) - 1) * 100)}</span>
        <input type="range" min={0.6} max={1.6} step={0.01} value={panel.saturation ?? 1} onChange={(event) => useStudio.getState().setSaturation(Number(event.target.value))} className="mt-1 w-full accent-vermilion" />
      </label>
    </div>
  );
}

function StylePanel() {
  const panel = useStudio((s) => s.project.panels.find((item) => item.id === s.selection.panelId));
  if (!panel) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">Texture</p>
      <div className="flex flex-wrap gap-1">
        {TONES.map((item) => (
          <Chip key={item.id} on={(panel.tone ?? "none") === item.id} label={item.label} onClick={() => useStudio.getState().setTone(item.id)} />
        ))}
      </div>
      <p className="text-sm font-medium">Falling over the scene</p>
      <div className="flex flex-wrap gap-1">
        {ATMOSPHERES.map((item) => (
          <Chip key={item.id} on={panel.atmosphere === item.id} label={item.label} onClick={() => useStudio.getState().setAtmosphere(item.id)} />
        ))}
      </div>
      <LookSliders />
      <button type="button" onClick={() => useStudio.getState().removePanel()} className="inline-flex h-10 items-center gap-2 text-sm text-muted">
        <Trash2 className="size-4" /> Remove this panel
      </button>
    </div>
  );
}

function Guide({ onHome }: { onHome: () => void }) {
  const steps = [
    ["Open Home", "You start with three empty frames. Click a frame to select it. The red label shows which one you are editing."],
    ["Pick a place", "In the edit panel, open Place. Choose a folder, then a picture. That becomes the background of the selected frame."],
    ["Add a person", "Open the library. Go to People, then Female or Male, then a shelf, then a person. Clothes, faces, moves, and actions are inside their folder. Click one to put it on the frame."],
    ["Move them", "Drag a person to place them. Face each other turns two people toward one another. Punch, guard, and swing stay, and aim at the other person. In front and Behind decide who covers whom when they overlap."],
    ["Write a line", "Open Line and add a line. Drag it. Choose speech, thought, shout, or caption."],
    ["Shape the page", "Page stacks the frames like a sheet. Scroll lays them in one tall strip. Add frame gives you another. Download saves the page. Start over clears it after you confirm."],
  ];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">Guide</p>
        <h1 className="font-display mt-1 text-3xl">How to make a page</h1>
        <p className="mt-2 text-sm text-ink-soft">You do not draw. You pick from the library and arrange it.</p>
        <ol className="mt-6 flex flex-col gap-3">
          {steps.map(([title, body], index) => (
            <li key={title} className="rounded-md border border-line bg-panel p-4">
              <p className="text-sm font-medium">{index + 1}. {title}</p>
              <p className="mt-1 text-sm text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onHome} className="mt-6 h-11 rounded-md bg-vermilion px-4 text-sm font-medium text-paper">
          Go to the page
        </button>
      </div>
    </div>
  );
}

function Premium({ onHome }: { onHome: () => void }) {
  const items = [
    ["More people", "Extra casts, periods, and outfits beyond the library you have now."],
    ["More places", "Rooms, cities, and weather that are not in the free shelves."],
    ["A saved series", "Keep many stories in the cloud, not only the page on this device."],
    ["A clean download", "Export without the small frame labels, at a larger size."],
    ["Share a link", "Send a reader a page they can open without the editor."],
  ];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">Premium</p>
        <h1 className="font-display mt-1 text-3xl">Premium features</h1>
        <p className="mt-2 text-sm text-ink-soft">These are not in the app yet. Home already includes the library, three frames, and download.</p>
        <ul className="mt-6 flex flex-col gap-3">
          {items.map(([title, body]) => (
            <li key={title} className="rounded-md border border-line bg-panel p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{title}</p>
                <span className="rounded-md bg-paper-2 px-2 py-1 text-xs text-muted">Later</span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onHome} className="mt-6 h-11 rounded-md border border-line bg-panel px-4 text-sm">
          Back to Home
        </button>
      </div>
    </div>
  );
}

function FormatButton({ id, label }: { id: "page" | "webtoon"; label: string }) {
  const format = useStudio((s) => s.project.format);
  const on = format === id;
  return (
    <button
      type="button"
      onClick={() => useStudio.getState().setFormat(id)}
      className={`h-9 rounded px-3 text-sm ${on ? "bg-ink text-paper" : "text-ink-soft"}`}
    >
      {label}
    </button>
  );
}

type Bag = "clothes" | "faces" | "moves" | "actions";
type LibSeg =
  | { t: "people" }
  | { t: "sex"; sex: CastSex }
  | { t: "shelf"; folder: CastFolder; sex: CastSex }
  | { t: "person"; id: string }
  | { t: "bag"; id: string; bag: Bag }
  | { t: "places" }
  | { t: "rooms"; folder: PlaceFolder }
  | { t: "wardrobe" }
  | { t: "props" }
  | { t: "yours" }
  | { t: "public" };

const EXTRA_MOVES: { id: PoseId; label: string }[] = [
  ...MOVES,
  { id: "toward", label: "Toward" },
  { id: "lookup", label: "Look up" },
];

function personPieces(character: (typeof CHARACTERS)[number]) {
  if (isStandOnly(character.id)) return character.outfits.length;
  const outfits = character.outfits.length;
  return outfits * (1 + FACES.length + EXTRA_MOVES.length + ACTS.length);
}

function currentActor() {
  const { selection, project } = useStudio.getState();
  const panel = project.panels.find((item) => item.id === selection.panelId);
  return panel?.actors.find((item) => item.id === selection.actorId) ?? null;
}

function giveClothes(characterId: string, outfitId: string) {
  const actor = currentActor();
  if (actor?.characterId === characterId) {
    useStudio.getState().patchActor({ outfitId, pieces: nextPieces(actor.pieces, outfitId), artId: null });
    return;
  }
  useStudio.getState().placeActor(characterId, outfitId);
  useStudio.getState().patchActor({ pieces: nextPieces(undefined, outfitId), artId: null });
}

function givePose(characterId: string, outfitId: string, poseId: PoseId, moodId: MoodId) {
  const actor = currentActor();
  if (actor?.characterId === characterId) {
    useStudio.getState().patchActor({ outfitId, poseId, moodId, shot: "full", y: 100, artId: null });
    return;
  }
  useStudio.getState().placeActor(characterId, outfitId);
  useStudio.getState().patchActor({ poseId, moodId, shot: "full", y: 100, artId: null });
}

function FolderRow({ label, count, open, onOpen }: { label: string; count: number; open?: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex h-12 w-full items-center gap-3 rounded-md border px-3 text-left ${open ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
    >
      <Folder className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
      <span className={`text-xs ${open ? "text-paper/70" : "text-muted"}`}>{count}</span>
      <ChevronRight className="size-4 shrink-0" />
    </button>
  );
}

function ItemTile({ label, src, fit, onPick, onRemove, share, onShare }: { label: string; src: string | null; fit: "cover" | "contain"; onPick: () => void; onRemove?: () => void; share?: "private" | "public"; onShare?: (next: "private" | "public") => void }) {
  return (
    <button type="button" onClick={onPick} className="relative overflow-hidden rounded-md border border-line bg-paper-2 text-left">
      {src ? (
        <img src={src} alt="" draggable={false} className={`h-24 w-full bg-paper ${fit === "cover" ? "object-cover" : "object-contain"}`} />
      ) : (
        <span className="grid h-24 w-full place-items-center bg-paper px-1 text-center text-[11px] text-muted">Clothes</span>
      )}
      <span className="block truncate px-1.5 py-1 text-xs">{label}</span>
      {onShare ? (
        <span className="block px-1.5 pb-1.5">
          <VisibilitySwitch value={share ?? "private"} onChange={onShare} />
        </span>
      ) : null}
      {onRemove ? (
        <span
          role="button"
          tabIndex={0}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="absolute top-1 right-1 rounded bg-white/90 px-1 text-[10px]"
        >
          Remove
        </span>
      ) : null}
    </button>
  );
}

function Library({ actor }: { actor: Actor | null }) {
  const [stack, setStack] = useState<LibSeg[]>([]);
  const [query, setQuery] = useState("");
  const userAssets = useUserLibrary();
  const here = stack[stack.length - 1];
  const q = query.trim().toLowerCase();

  const crumbs = ["Library", ...stack.map((seg) => {
    if (seg.t === "people") return "People";
    if (seg.t === "sex") return seg.sex === "female" ? "Female" : "Male";
    if (seg.t === "shelf") return CAST_FOLDERS.find((item) => item.id === seg.folder)?.label ?? "Shelf";
    if (seg.t === "person") return characterById(seg.id).name;
    if (seg.t === "bag") {
      return seg.bag === "clothes" ? "Clothes" : seg.bag === "faces" ? "Faces" : seg.bag === "moves" ? "Moves" : "Actions";
    }
    if (seg.t === "places") return "Places";
    if (seg.t === "wardrobe") return "Wardrobe";
    if (seg.t === "props") return "Props";
    if (seg.t === "yours") return "Yours";
    if (seg.t === "public") return "Public";
    return PLACE_FOLDERS.find((item) => item.id === seg.folder)?.label ?? "Places";
  })];

  function push(seg: LibSeg) {
    setStack((prev) => [...prev, seg]);
    setQuery("");
  }
  function jump(index: number) {
    setStack((prev) => prev.slice(0, index));
    setQuery("");
  }

  const hits = q
    ? [
        ...CHARACTERS.flatMap((character) =>
          character.outfits.flatMap((outfit) => {
            const rows: { key: string; label: string; src: string; fit: "cover" | "contain"; pick: () => void }[] = [];
            const base = `${character.name} ${outfit.name}`.toLowerCase();
            if (base.includes(q) || character.note.toLowerCase().includes(q)) {
              rows.push({
                key: `${character.id}-${outfit.id}`,
                label: `${character.name} · ${outfit.name}`,
                src: outfitSrc(character.id, outfit.id),
                fit: "contain",
                pick: () => giveClothes(character.id, outfit.id),
              });
            }
            for (const face of FACES) {
              if (`${base} ${face.label}`.includes(q)) {
                rows.push({
                  key: `${character.id}-${outfit.id}-f-${face.id}`,
                  label: `${character.name} · ${face.label} · ${outfit.name}`,
                  src: figureSrc(character.id, outfit.id, "stand", face.id),
                  fit: "contain",
                  pick: () => givePose(character.id, outfit.id, "stand", face.id),
                });
              }
            }
            for (const move of EXTRA_MOVES) {
              if (`${base} ${move.label}`.includes(q)) {
                rows.push({
                  key: `${character.id}-${outfit.id}-m-${move.id}`,
                  label: `${character.name} · ${move.label} · ${outfit.name}`,
                  src: figureSrc(character.id, outfit.id, move.id, "calm"),
                  fit: "contain",
                  pick: () => givePose(character.id, outfit.id, move.id, "calm"),
                });
              }
            }
            for (const act of ACTS) {
              if (`${base} ${act.label}`.includes(q)) {
                rows.push({
                  key: `${character.id}-${outfit.id}-a-${act.id}`,
                  label: `${character.name} · ${act.label} · ${outfit.name}`,
                  src: figureSrc(character.id, outfit.id, act.id, "calm"),
                  fit: "contain",
                  pick: () => givePose(character.id, outfit.id, act.id, "calm"),
                });
              }
            }
            return rows;
          }),
        ),
        ...LOCATIONS.filter((place) => place.name.toLowerCase().includes(q)).map((place) => ({
          key: place.id,
          label: place.name,
          src: sceneSrc(place.id, "clear"),
          fit: "cover" as const,
          pick: () => useStudio.getState().setScene(place.id, "clear"),
        })),
        ...userAssets.filter((item) => item.name.toLowerCase().includes(q)).map((item) => ({
          key: item.id,
          label: `${item.name} · ${item.shared ? "public" : "yours"}`,
          src: item.src,
          fit: item.kind === "background" ? "cover" as const : "contain" as const,
          pick: () => applyUserDrawing(item),
        })),
      ].slice(0, 80)
    : [];

  let folders: { key: string; label: string; count: number; open?: boolean; go: () => void }[] = [];
  let items: { key: string; label: string; src: string | null; fit: "cover" | "contain"; pick: () => void; remove?: () => void; share?: "private" | "public"; onShare?: (next: "private" | "public") => void }[] = [];

  if (!here) {
    folders = [
      { key: "people", label: "People", count: CHARACTERS.reduce((sum, character) => sum + personPieces(character), 0), go: () => push({ t: "people" }) },
      { key: "wardrobe", label: "Wardrobe", count: WARDROBE.length, go: () => push({ t: "wardrobe" }) },
      { key: "places", label: "Places", count: LOCATIONS.length, go: () => push({ t: "places" }) },
      { key: "props", label: "Props", count: PROPS.length, go: () => push({ t: "props" }) },
      { key: "yours", label: "Yours", count: userAssets.filter((item) => !item.shared).length, go: () => push({ t: "yours" }) },
      { key: "public", label: "Public", count: userAssets.filter((item) => item.shared).length, go: () => push({ t: "public" }) },
    ];
  } else if (here.t === "people") {
    folders = CAST_SEXES.map((sex) => ({
      key: sex.id,
      label: sex.label,
      count: CHARACTERS.filter((character) => character.sex === sex.id).reduce((sum, character) => sum + personPieces(character), 0),
      go: () => push({ t: "sex", sex: sex.id }),
    }));
  } else if (here.t === "sex") {
    folders = CAST_FOLDERS.map((folder) => ({
      key: folder.id,
      label: folder.label,
      count: CHARACTERS.filter((character) => character.sex === here.sex && character.folder === folder.id).reduce((sum, character) => sum + personPieces(character), 0),
      go: () => push({ t: "shelf", folder: folder.id, sex: here.sex }),
    })).filter((folder) => folder.count > 0);
  } else if (here.t === "shelf") {
    folders = CHARACTERS.filter((character) => character.sex === here.sex && character.folder === here.folder).map((character) => ({
      key: character.id,
      label: character.name,
      count: personPieces(character),
      open: actor?.characterId === character.id,
      go: () => push({ t: "person", id: character.id }),
    }));
  } else if (here.t === "person") {
    const character = characterById(here.id);
    const outfits = character.outfits.length;
    const standing = isStandOnly(character.id);
    folders = [
      { key: "clothes", label: "Clothes", count: standing ? outfits : Math.max(outfits, wardrobeFor(character.id).length), go: () => push({ t: "bag", id: here.id, bag: "clothes" }) },
      { key: "faces", label: "Faces", count: standing ? outfits * 3 : outfits * FACES.length, go: () => push({ t: "bag", id: here.id, bag: "faces" }) },
      { key: "moves", label: "Moves", count: standing ? outfits * 2 : outfits * EXTRA_MOVES.length, go: () => push({ t: "bag", id: here.id, bag: "moves" }) },
      { key: "actions", label: "Actions", count: standing ? outfits * FIGHTS.length : outfits * ACTS.length, go: () => push({ t: "bag", id: here.id, bag: "actions" }) },
    ];
  } else if (here.t === "bag") {
    const character = characterById(here.id);
    if (here.bag === "clothes") {
      const wardrobe = wardrobeFor(character.id);
      items = wardrobe.length
        ? wardrobe.map((outfit) => ({
            key: outfit.id,
            label: `${outfit.name} · ${categoryLabel(outfit.category)}`,
            src: figureSrc(character.id, outfit.id, "stand", "calm"),
            fit: "contain" as const,
            pick: () => giveClothes(character.id, outfit.id),
          }))
        : character.outfits.map((outfit) => ({
            key: outfit.id,
            label: outfit.name,
            src: outfit.src,
            fit: "contain" as const,
            pick: () => giveClothes(character.id, outfit.id),
          }));
    } else if (here.bag === "faces") {
      items = character.outfits.flatMap((outfit) =>
        (isStandOnly(character.id) ? facesFor(character.id, outfit.id) : FACES).map((face) => ({
          key: `${outfit.id}-${face.id}`,
          label: `${face.label} · ${outfit.name}`,
          src: figureSrc(character.id, outfit.id, "stand", face.id),
          fit: "contain" as const,
          pick: () => givePose(character.id, outfit.id, "stand", face.id),
        })),
      );
    } else if (here.bag === "moves") {
      items = character.outfits.flatMap((outfit) =>
        (isStandOnly(character.id) ? movesFor(character.id, outfit.id) : EXTRA_MOVES).map((move) => ({
          key: `${outfit.id}-${move.id}`,
          label: `${move.label} · ${outfit.name}`,
          src: figureSrc(character.id, outfit.id, move.id, "calm"),
          fit: "contain" as const,
          pick: () => givePose(character.id, outfit.id, move.id, "calm"),
        })),
      );
    } else {
      items = character.outfits.flatMap((outfit) =>
        (isStandOnly(character.id) ? FIGHTS : ACTS).map((act) => ({
          key: `${outfit.id}-${act.id}`,
          label: `${act.label} · ${outfit.name}`,
          src: figureSrc(character.id, outfit.id, act.id, "calm"),
          fit: "contain" as const,
          pick: () => givePose(character.id, outfit.id, act.id, "calm"),
        })),
      );
    }
  } else if (here.t === "wardrobe") {
    const who = actor?.characterId ?? CHARACTERS[0].id;
    folders = CHARACTERS.map((character) => ({
      key: character.id,
      label: character.name,
      count: wardrobeFor(character.id).length,
      go: () => push({ t: "person", id: character.id }),
    }));
    items = wardrobeFor(who).map((outfit) => ({
      key: outfit.id,
      label: `${characterById(who).name} · ${outfit.name}`,
      src: figureSrc(who, outfit.id, "stand", "calm"),
      fit: "contain" as const,
      pick: () => giveClothes(who, outfit.id),
    }));
  } else if (here.t === "yours") {
    items = userAssets.filter((item) => !item.shared && item.name.toLowerCase().includes(q)).map((item) => ({
      key: item.id,
      label: `${item.name} · ${item.kind}`,
      src: item.src,
      fit: item.kind === "background" ? "cover" as const : "contain" as const,
      pick: () => applyUserDrawing(item),
      remove: () => void removeUserAsset(item.id),
      share: item.visibility === "public" ? "public" as const : "private" as const,
      onShare: (next: "private" | "public") => void commitVisibility(item.id, next),
    }));
  } else if (here.t === "public") {
    items = userAssets.filter((item) => item.shared && item.name.toLowerCase().includes(q)).map((item) => ({
      key: item.id,
      label: `${item.name} · ${item.kind}`,
      src: item.src,
      fit: item.kind === "background" ? "cover" as const : "contain" as const,
      pick: () => applyUserDrawing(item),
    }));
  } else if (here.t === "props") {
    items = PROPS.filter((item) => item.name.toLowerCase().includes(q)).map((item) => ({
      key: item.id,
      label: item.name,
      src: item.src,
      fit: "contain" as const,
      pick: () => useStudio.getState().placeProp(item.id),
    }));
  } else if (here.t === "places") {
    folders = PLACE_FOLDERS.map((folder) => ({
      key: folder.id,
      label: folder.label,
      count: LOCATIONS.filter((place) => place.folder === folder.id).length,
      go: () => push({ t: "rooms", folder: folder.id }),
    }));
  } else if (here.t === "rooms") {
    items = LOCATIONS.filter((place) => place.folder === here.folder).map((place) => ({
      key: place.id,
      label: place.name,
      src: sceneSrc(place.id, "clear"),
      fit: "cover" as const,
      pick: () => useStudio.getState().setScene(place.id, "clear"),
    }));
  }

  return (
    <div className="flex min-h-0 flex-1">
      <nav className={`${stack.length ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col gap-1 overflow-y-auto p-3 md:w-60 md:border-r md:border-line`}>
        <p className="px-1 pb-1 text-xs font-medium tracking-wide text-muted uppercase">Folders</p>
        <FolderRow label="People" count={CHARACTERS.reduce((sum, character) => sum + personPieces(character), 0)} open={stack[0]?.t === "people"} onOpen={() => setStack([{ t: "people" }])} />
        {CAST_SEXES.map((sex) => (
          <button
            key={sex.id}
            type="button"
            onClick={() => setStack([{ t: "people" }, { t: "sex", sex: sex.id }])}
            className={`ml-4 flex h-10 items-center gap-2 rounded-md px-2 text-left text-sm ${stack.some((seg) => seg.t === "sex" && seg.sex === sex.id) ? "bg-ink text-paper" : "text-ink-soft"}`}
          >
            <Folder className="size-3.5" />
            {sex.label}
          </button>
        ))}
        <FolderRow label="Wardrobe" count={WARDROBE.length} open={stack[0]?.t === "wardrobe"} onOpen={() => setStack([{ t: "wardrobe" }])} />
        <FolderRow label="Places" count={LOCATIONS.length} open={stack[0]?.t === "places"} onOpen={() => setStack([{ t: "places" }])} />
        <FolderRow label="Props" count={PROPS.length} open={stack[0]?.t === "props"} onOpen={() => setStack([{ t: "props" }])} />
        <FolderRow label="Yours" count={userAssets.filter((item) => !item.shared).length} open={stack[0]?.t === "yours"} onOpen={() => setStack([{ t: "yours" }])} />
        <FolderRow label="Public" count={userAssets.filter((item) => item.shared).length} open={stack[0]?.t === "public"} onOpen={() => setStack([{ t: "public" }])} />
        {PLACE_FOLDERS.map((folder) => (
          <button
            key={folder.id}
            type="button"
            onClick={() => setStack([{ t: "places" }, { t: "rooms", folder: folder.id }])}
            className={`ml-4 flex h-10 items-center gap-2 rounded-md px-2 text-left text-sm ${stack.some((seg) => seg.t === "rooms" && seg.folder === folder.id) ? "bg-ink text-paper" : "text-ink-soft"}`}
          >
            <Folder className="size-3.5" />
            {folder.label}
          </button>
        ))}
      </nav>
      <div className={`${stack.length || q ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-1 flex-col`}>
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-line px-3 py-2">
          {stack.length ? (
            <button type="button" onClick={() => jump(stack.length - 1)} className="mr-1 inline-flex h-9 items-center gap-1 text-sm text-ink-soft md:hidden">
              <ChevronLeft className="size-4" />
              Back
            </button>
          ) : null}
          {crumbs.map((label, index) => (
            <button key={`${label}-${index}`} type="button" onClick={() => jump(index)} className="text-sm text-ink-soft">
              {index ? " / " : ""}
              <span className={index === crumbs.length - 1 ? "text-ink" : ""}>{label}</span>
            </button>
          ))}
        </div>
        <label className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
          <Search className="size-4 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the library"
            className="h-10 w-full bg-transparent text-sm outline-none"
          />
        </label>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <p className="mb-3 text-sm text-ink-soft">Open a folder, then click an item. It goes on the frame you have selected.</p>
          {q ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {hits.map((item) => (
                <ItemTile key={item.key} label={item.label} src={item.src} fit={item.fit} onPick={item.pick} />
              ))}
              {hits.length === 0 ? <p className="text-sm text-muted">Nothing under that name.</p> : null}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {here?.t === "yours" ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-ink-soft">Ready-made people and places are free. Uploading your own cast and using it on those backgrounds is Creator Pro. The server checks the plan before a file is saved. A file is still refused if the shape would sit wrong on a panel.</p>
                  <AssetFitHelp />
                  <div className="flex flex-wrap gap-1">
                    {([
                      ["character", "Character"],
                      ["outfit", "Outfit"],
                      ["expression", "Expression"],
                      ["pose", "Pose"],
                      ["background", "Background"],
                      ["prop", "Prop"],
                    ] as const).map(([kind, label]) => (
                      <AddOwnFile
                        key={kind}
                        kind={kind}
                        label={label}
                        ownerId={
                          kind === "character" || kind === "background" || kind === "prop"
                            ? undefined
                            : actor?.characterId.startsWith("user:")
                              ? actor.characterId.slice(5)
                              : actor
                                ? `cast:${actor.characterId}`
                                : undefined
                        }
                        className="inline-flex h-9 cursor-pointer items-center rounded-full bg-ink px-3 text-xs text-paper"
                      />
                    ))}
                  </div>
                </div>
              ) : null}
              {folders.length ? (
                <div className="flex flex-col gap-1">
                  {folders.map((folder) => (
                    <FolderRow key={folder.key} label={folder.label} count={folder.count} open={folder.open} onOpen={folder.go} />
                  ))}
                </div>
              ) : null}
              {items.length ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {items.map((item) => (
                    <ItemTile key={item.key} label={item.label} src={item.src} fit={item.fit} onPick={item.pick} onRemove={item.remove} share={item.share} onShare={item.onShare} />
                  ))}
                </div>
              ) : null}
              {!folders.length && !items.length ? <p className="text-sm text-muted">{here?.t === "yours" ? "Nothing of yours yet. Add a character, outfit, expression, pose, background, or prop." : here?.t === "public" ? "Nothing is public yet. Creator Pro can switch a private drawing to public." : "Open a folder. People and places are filed inside."}</p> : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FrameTree({ node, slice, separate, reading = false }: { node: LayoutNode; slice: Slice; separate: boolean; reading?: boolean }) {
  const panels = useStudio((s) => s.project.panels);
  if (node.t === "panel") {
    const index = Math.max(0, panels.findIndex((item) => item.id === node.id));
    const sliced = slice.w < 0.999 || slice.h < 0.999;
    return <PanelFrame panelId={node.id} index={index} reading={reading} fill={!separate} slice={sliced ? slice : null} />;
  }
  if (node.t === "stack") {
    return (
      <div className="flex flex-col gap-3">
        {node.children.map((child, index) => (
          <FrameTree key={nodeKey(child, index)} node={child} slice={FULL_SLICE} separate reading={reading} />
        ))}
      </div>
    );
  }
  const count = node.children.length;
  return (
    <div className={`flex gap-1 ${separate ? "aspect-video" : "h-full"} ${node.axis === "h" ? "flex-col" : ""}`}>
      {node.children.map((child, index) => {
        const next = node.axis === "v"
          ? { x: slice.x + (slice.w * index) / count, y: slice.y, w: slice.w / count, h: slice.h }
          : { x: slice.x, y: slice.y + (slice.h * index) / count, w: slice.w, h: slice.h / count };
        return (
          <div key={nodeKey(child, index)} className="relative min-h-0 min-w-0 flex-1">
            <FrameTree node={child} slice={next} separate={false} reading={reading} />
          </div>
        );
      })}
    </div>
  );
}

function nodeKey(node: LayoutNode, index: number) {
  if (node.t === "panel") return node.id;
  return `${node.t}-${node.t === "cut" ? node.axis : "stack"}-${index}-${node.children.length}`;
}

function PanelFrame({ panelId, index, reading = false, fill = false, slice = null }: { panelId: string; index: number; reading?: boolean; fill?: boolean; slice?: Slice | null }) {
  const panel = useStudio((s) => s.project.panels.find((item) => item.id === panelId));
  const selected = useStudio((s) => s.selection.panelId === panelId);
  if (!panel) return null;
  const location = locationById(panel.locationId);
  const placeName = panel.locationId.startsWith("user:") ? userAsset(panel.locationId.slice(5))?.name ?? "Your place" : location.name;
  const close = panel.actors.find((actor) => (actor.shot ?? "full") !== "full");
  const burst = panel.plate ? { src: panel.plate, label: "Burst" } : close ? closeBurst(close) : null;
  return (
    <section
      id={reading ? undefined : `frame-${panel.id}`}
      className={`relative isolate overflow-hidden rounded-md border bg-ink ${fill ? "h-full w-full" : "aspect-video"} ${reading ? "pointer-events-none border-transparent" : selected ? "border-vermilion ring-2 ring-vermilion" : "border-[#eadfd4]"}`}
      onPointerDown={reading ? undefined : () => useStudio.getState().selectPanel(panel.id)}
    >
      <img
        src={burst ? burst.src : sceneSrc(panel.locationId, panel.weatherId)}
        alt=""
        draggable={false}
        className={slice ? "pointer-events-none absolute max-w-none object-cover" : "pointer-events-none absolute inset-0 h-full w-full object-cover"}
        style={
          slice
            ? {
                width: `${100 / slice.w}%`,
                height: `${100 / slice.h}%`,
                left: `${(-slice.x / slice.w) * 100}%`,
                top: `${(-slice.y / slice.h) * 100}%`,
                objectPosition: `${panel.panX ?? 50}% ${panel.panY ?? 50}%`,
                filter: burst ? undefined : gradeFilter(panel.grade ?? "natural", panel.light, panel.warmth ?? 0, panel.saturation ?? 1),
              }
            : burst
              ? undefined
              : {
                  filter: gradeFilter(panel.grade ?? "natural", panel.light, panel.warmth ?? 0, panel.saturation ?? 1),
                  objectPosition: `${panel.panX ?? 50}% ${panel.panY ?? 50}%`,
                }
        }
      />
      {toneSrc(panel.tone) && !burst ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url(${toneSrc(panel.tone)})`,
            backgroundRepeat: panel.tone === "speed" ? "no-repeat" : "repeat",
            backgroundSize: panel.tone === "speed" ? "cover" : "240px",
            opacity: panel.tone === "speed" ? 0.55 : 0.38,
          }}
        />
      ) : null}
      {panel.actors
        .slice()
        .sort((a, b) => a.z - b.z)
        .map((actor) => (
          <ActorSprite key={actor.id} panelId={panel.id} actor={actor} reading={reading} />
        ))}
      {(panel.props ?? []).map((prop) => (
        <PropSprite key={prop.id} panelId={panel.id} prop={prop} reading={reading} />
      ))}
      {panel.atmosphere && panel.atmosphere !== "none" ? <div className={`koma-atmo ${panel.atmosphere}`} /> : null}
      {panel.bubbles.map((bubble) => (
        <BubbleMark key={bubble.id} panelId={panel.id} bubble={bubble} reading={reading} />
      ))}
      {reading ? null : (
        <span className={`pointer-events-none absolute bottom-2 left-2 rounded-md px-2 py-1 text-xs ${selected ? "bg-vermilion text-paper" : "bg-ink/80 text-paper"}`}>
          Frame {index + 1} · {burst ? burst.label : placeName}
        </span>
      )}
    </section>
  );
}

function PropSprite({ panelId, prop, reading = false }: { panelId: string; prop: PropInstance; reading?: boolean }) {
  const selected = useStudio((s) => s.selection.propId === prop.id);
  const art = propById(prop.propId);
  if (!art) return null;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={art.name}
      className="absolute touch-none"
      style={{
        left: `${prop.x}%`,
        top: `${prop.y}%`,
        height: `${22 * prop.scale}%`,
        transform: `translate(-50%, -50%) scaleX(${prop.flip ? -1 : 1})`,
        zIndex: 10 + prop.z,
      }}
      onPointerDown={(event) => {
        if (reading) return;
        event.stopPropagation();
        useStudio.getState().selectProp(panelId, prop.id);
        const frame = (event.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        const origin = { x: prop.x, y: prop.y };
        const move = (ev: PointerEvent) => {
          const dx = ((ev.clientX - startX) / frame.width) * 100;
          const dy = ((ev.clientY - startY) / frame.height) * 100;
          useStudio.getState().patchProp({
            x: Math.min(96, Math.max(4, origin.x + dx)),
            y: Math.min(92, Math.max(8, origin.y + dy)),
          });
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      }}
    >
      <img
        src={art.src}
        alt=""
        draggable={false}
        className="h-full w-auto max-w-none select-none"
        style={selected && !reading ? { filter: "drop-shadow(1px 0 0 #c4553a) drop-shadow(-1px 0 0 #c4553a) drop-shadow(0 1px 0 #c4553a) drop-shadow(0 -1px 0 #c4553a)" } : undefined}
      />
    </div>
  );
}

function PropControls({ prop }: { prop: PropInstance }) {
  const art = propById(prop.propId);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">{art?.name ?? "Prop"}</p>
      <p className="text-xs text-muted">Drag it on the frame. In front and Behind also cover people.</p>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" onClick={() => useStudio.getState().patchProp({ scale: Math.max(0.45, prop.scale - 0.15) })} className="h-11 rounded-md border border-line text-sm">Smaller</button>
        <button type="button" onClick={() => useStudio.getState().patchProp({ scale: Math.min(2.4, prop.scale + 0.15) })} className="h-11 rounded-md border border-line text-sm">Larger</button>
        <button type="button" onClick={() => useStudio.getState().patchProp({ flip: !prop.flip })} className="h-11 rounded-md border border-line text-sm">Flip</button>
        <button type="button" onClick={() => useStudio.getState().orderProp(1)} className="h-11 rounded-md border border-line text-sm">In front</button>
        <button type="button" onClick={() => useStudio.getState().orderProp(-1)} className="h-11 rounded-md border border-line text-sm">Behind</button>
        <button type="button" onClick={() => useStudio.getState().removeProp()} className="h-11 rounded-md border border-line text-sm text-vermilion">Remove</button>
      </div>
    </div>
  );
}

function ActorSprite({ panelId, actor, reading = false }: { panelId: string; actor: Actor; reading?: boolean }) {
  const selected = useStudio((s) => s.selection.actorId === actor.id);
  const look = resolveCharacter(actor);
  const shot = actor.shot ?? "full";
  const custom = actor.artId ? userSrc(actor.artId) : actor.characterId.startsWith("user:") ? userSrc(actor.characterId.slice(5)) : null;
  const src = custom ?? (shot === "full" ? figureSrc(actor.characterId, actor.outfitId, look.pose, look.mood) : closeSrc(actor.characterId, look.mood));
  const shown = useRecolored(src, custom ? null : actor.hair ?? null, custom ? null : actor.cloth ?? null);
  const close = shot !== "full";
  const name = actor.characterId.startsWith("user:") ? userAsset(actor.artId ?? actor.characterId.slice(5))?.name ?? "Your character" : characterById(actor.characterId).name;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={name}
      className="absolute touch-none"
      style={{
        left: `${actor.x}%`,
        top: `${actor.y}%`,
        height: close
          ? `${(shot === "face" ? 155 : 92) * actor.scale}%`
          : `${FIGURE_PANEL_RATIO * 100 * actor.scale * poseScale(look.pose)}%`,
        transform: close
          ? `translate(-50%, ${shot === "face" ? "-8%" : "-6%"}) scaleX(${actor.flip ? -1 : 1})`
          : `translate(-50%, -100%) scaleX(${actor.flip ? -1 : 1})`,
        zIndex: 10 + actor.z,
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
        useStudio.getState().selectActor(panelId, actor.id);
        const frame = (event.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        const origin = { x: actor.x, y: actor.y };
        event.currentTarget.setPointerCapture(event.pointerId);
        const move = (ev: PointerEvent) => {
          const dx = ((ev.clientX - startX) / frame.width) * 100;
          const dy = ((ev.clientY - startY) / frame.height) * 100;
          useStudio.getState().patchActor({
            x: Math.min(96, Math.max(4, origin.x + dx)),
            y: close
              ? Math.min(70, Math.max(0, origin.y + dy))
              : Math.min(108, Math.max(40, origin.y + dy)),
          });
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      }}
    >
      <img
        src={shown}
        alt=""
        draggable={false}
        className="h-full w-auto max-w-none select-none"
        style={selected && !reading ? { filter: "drop-shadow(1px 0 0 #c4553a) drop-shadow(-1px 0 0 #c4553a) drop-shadow(0 1px 0 #c4553a) drop-shadow(0 -1px 0 #c4553a)" } : undefined}
      />
    </div>
  );
}

function bubbleBox(kind: BubbleKind) {
  return kind === "caption" ? 70 : 38;
}

function BubbleMark({ panelId, bubble, reading = false }: { panelId: string; bubble: Bubble; reading?: boolean }) {
  const selected = useStudio((s) => s.selection.bubbleId === bubble.id);
  const actors = useStudio((s) => s.project.panels.find((item) => item.id === panelId)?.actors ?? []);
  const width = bubbleBox(bubble.kind);
  const x = Math.min(Math.max(2, bubble.x), 98 - width);
  const y = Math.min(Math.max(2, bubble.y), bubble.kind === "caption" ? 86 : 72);
  const linked = actors.find((item) => item.id === bubble.speakerId);
  const speaker =
    linked ??
    actors.reduce<Actor | undefined>((best, actor) => {
      if (!best) return actor;
      const bestD = Math.abs(best.x - (x + width / 2));
      return Math.abs(actor.x - (x + width / 2)) < bestD ? actor : best;
    }, undefined);
  const head = speaker ? ((speaker.shot ?? "full") === "full" ? Math.max(8, speaker.y - 62) : speaker.y) : y + 40;
  const dx = (speaker?.x ?? x + width / 2) - (x + width / 2);
  const dy = head - (y + 10);
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const tail =
    bubble.kind === "caption"
      ? null
      : vertical
        ? { left: "46%", top: dy >= 0 ? "calc(100% - 2px)" : "-14px", rotate: dy >= 0 ? 0 : 180 }
        : { left: dx >= 0 ? "calc(100% - 8px)" : "-10px", top: "42%", rotate: dx >= 0 ? -90 : 90 };
  return (
    <div
      role="button"
      tabIndex={0}
      className={`absolute touch-none ${selected && !reading ? "outline-2 outline-offset-2 outline-vermilion" : ""}`}
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, zIndex: 40 }}
      onPointerDown={(event) => {
        event.stopPropagation();
        useStudio.getState().selectBubble(panelId, bubble.id);
        const frame = (event.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        const origin = { x: bubble.x, y: bubble.y };
        const move = (ev: PointerEvent) => {
          const dxMove = ((ev.clientX - startX) / frame.width) * 100;
          const dyMove = ((ev.clientY - startY) / frame.height) * 100;
          useStudio.getState().patchBubble({
            x: Math.min(98 - width, Math.max(2, origin.x + dxMove)),
            y: Math.min(bubble.kind === "caption" ? 86 : 72, Math.max(2, origin.y + dyMove)),
          });
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      }}
    >
      <div className={`koma-bubble ${bubble.kind}`}>{bubble.text}</div>
      {tail && bubble.kind === "thought" ? (
        <div className="pointer-events-none absolute" style={{ left: tail.left, top: tail.top, transform: `rotate(${tail.rotate}deg)`, transformOrigin: "20% 0" }}>
          <span className="absolute left-1 h-3 w-3 rounded-full border-2 border-ink bg-[#fffaf3]" />
          <span className="absolute left-5 top-1 h-2 w-2 rounded-full border-2 border-ink bg-[#fffaf3]" />
          <span className="absolute left-8 top-2 h-1.5 w-1.5 rounded-full border-2 border-ink bg-[#fffaf3]" />
        </div>
      ) : null}
      {tail && bubble.kind !== "thought" ? (
        <svg
          className="pointer-events-none absolute h-4 w-5"
          style={{ left: tail.left, top: tail.top, transform: `rotate(${tail.rotate}deg)`, transformOrigin: "50% 0" }}
          viewBox="0 0 20 16"
          aria-hidden
        >
          <polygon points="1,1 19,1 10,15" fill="#fffaf3" stroke="#1c1917" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ) : null}
    </div>
  );
}

function Inspector({
  panelId,
  actor,
  bubble,
  onOpenLibrary,
}: {
  panelId: string | null;
  actor: Actor | null;
  bubble: Bubble | null;
  onOpenLibrary: () => void;
}) {
  const panel = useStudio((s) => s.project.panels.find((item) => item.id === panelId));
  const [section, setSection] = useState<"place" | "figure" | "line">("place");
  useEffect(() => {
    if (actor) setSection("figure");
  }, [actor?.id]);
  useEffect(() => {
    if (bubble) setSection("line");
  }, [bubble?.id]);
  if (!panel) return null;
  const location = locationById(panel.locationId);
  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 grid grid-cols-3 gap-1 border-b border-line bg-paper p-2">
        {(
          [
            ["place", "Place"],
            ["figure", "Person"],
            ["line", "Line"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`h-11 rounded-md border text-sm ${section === id ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-4 p-3">
        <p className="text-sm text-ink-soft">
          {section === "place"
            ? "Choose where this frame happens."
            : section === "figure"
              ? "Open the library to add someone, then change their face, clothes, or pose."
              : "Write what they say. Drag a line to move it."}
        </p>
        {section === "place" ? (
          <section>
            <div className="flex flex-wrap gap-1">
              {PLACE_FOLDERS.map((item) => (
                <Chip
                  key={item.id}
                  on={location.folder === item.id}
                  label={item.label}
                  onClick={() => {
                    const first = LOCATIONS.find((place) => place.folder === item.id);
                    if (first) useStudio.getState().setScene(first.id, "clear");
                  }}
                />
              ))}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {LOCATIONS.filter((item) => item.folder === location.folder).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => useStudio.getState().setScene(item.id, placeHasWeather(item.id) ? panel.weatherId : "clear")}
                  className={`overflow-hidden rounded-sm border text-left ${panel.locationId === item.id ? "border-vermilion" : "border-line"}`}
                >
                  <img src={sceneSrc(item.id, "clear")} alt="" className="aspect-video w-full object-cover" />
                  <span className="block px-1 py-1 text-xs">{item.name}</span>
                </button>
              ))}
            </div>
            {placeHasWeather(panel.locationId) ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {WEATHERS.map((weather) => (
                  <button
                    key={weather.id}
                    type="button"
                    onClick={() => useStudio.getState().setScene(panel.locationId, weather.id)}
                    className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border text-sm ${panel.weatherId === weather.id ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
                  >
                    <WeatherIcon id={weather.id} />
                    {weather.id === "glow" ? location.glowLabel : weather.label}
                  </button>
                ))}
              </div>
            ) : null}
            <label className="mt-3 block text-xs text-muted">
              Light
              <input
                type="range"
                min={0.7}
                max={1.25}
                step={0.01}
                value={panel.light}
                onChange={(event) => useStudio.getState().setLight(Number(event.target.value))}
                className="mt-1 w-full accent-vermilion"
                suppressHydrationWarning
              />
            </label>
            <p className="mt-3 text-xs text-muted">Look</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {GRADES.map((grade) => (
                <Chip
                  key={grade.id}
                  on={panel.grade === grade.id}
                  label={grade.label}
                  onClick={() => useStudio.getState().setGrade(grade.id)}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">Texture</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {TONES.map((item) => (
                <Chip
                  key={item.id}
                  on={(panel.tone ?? "none") === item.id}
                  label={item.label}
                  onClick={() => useStudio.getState().setTone(item.id)}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">Falling over the scene</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {ATMOSPHERES.map((item) => (
                <Chip
                  key={item.id}
                  on={panel.atmosphere === item.id}
                  label={item.label}
                  onClick={() => useStudio.getState().setAtmosphere(item.id)}
                />
              ))}
            </div>
            <label className="mt-3 block text-xs text-muted">
              Frame sideways
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={panel.panX ?? 50}
                onChange={(event) => useStudio.getState().setPan(Number(event.target.value), panel.panY ?? 50)}
                className="mt-1 w-full accent-vermilion"
                suppressHydrationWarning
              />
            </label>
            <label className="mt-2 block text-xs text-muted">
              Frame up and down
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={panel.panY ?? 50}
                onChange={(event) => useStudio.getState().setPan(panel.panX ?? 50, Number(event.target.value))}
                className="mt-1 w-full accent-vermilion"
                suppressHydrationWarning
              />
            </label>
            <button
              type="button"
              onClick={() => useStudio.getState().removePanel()}
              className="mt-2 inline-flex h-11 items-center gap-2 text-sm text-muted"
            >
              <Trash2 className="size-4" /> Remove this frame
            </button>
          </section>
        ) : null}

        {section === "figure" ? (
          <section>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Person</p>
              <button type="button" onClick={() => useStudio.getState().addBubble()} className="text-sm text-vermilion">
                Add line
              </button>
            </div>
            {actor ? (
              <FigureControls actor={actor} />
            ) : (
              <div className="mt-2 rounded-md border border-dashed border-line bg-paper-2 p-3">
                <p className="text-sm text-ink-soft">Nobody is selected on this frame.</p>
                <button type="button" onClick={onOpenLibrary} className="mt-3 h-11 rounded-md bg-vermilion px-3 text-sm font-medium text-paper">
                  Pick someone from the library
                </button>
              </div>
            )}
          </section>
        ) : null}

        {section === "line" ? (
          <section>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Line</p>
              <button type="button" onClick={() => useStudio.getState().addBubble()} className="text-sm text-vermilion">
                Add line
              </button>
            </div>
            {bubble ? <BubbleControls bubble={bubble} /> : (
              <div className="mt-2 rounded-md border border-dashed border-line bg-paper-2 p-3">
                <p className="text-sm text-ink-soft">No line selected.</p>
                <button type="button" onClick={() => useStudio.getState().addBubble()} className="mt-3 h-11 rounded-md bg-ink px-3 text-sm text-paper">
                  Add a line
                </button>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function BeatRow({
  label,
  items,
}: {
  label: string;
  items: { id: string; label: string; src: string; crop: "head" | "body"; on: boolean; pick: () => void }[];
}) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <div className={`mt-1 grid gap-1 ${label === "Face" ? "grid-cols-3" : "grid-cols-4"}`}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.pick}
            className={`overflow-hidden rounded-md border bg-paper-2 ${item.on ? "border-ink" : "border-line"}`}
          >
            <img
              src={item.src}
              alt=""
              draggable={false}
              className={
                item.crop === "head"
                  ? "h-16 w-full bg-paper object-contain object-top"
                  : "h-16 w-full object-contain object-bottom"
              }
            />
            <span className={`block truncate px-0.5 py-1 text-[11px] leading-none ${item.on ? "bg-ink text-paper" : ""}`}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function layerNote(actor: Actor) {
  const peers = useStudio.getState().project.panels.find((panel) => panel.actors.some((item) => item.id === actor.id))?.actors ?? [];
  if (peers.length < 2) return "Place a second person over this one. In front and Behind decide who covers whom.";
  const top = Math.max(...peers.map((item) => item.z));
  const bottom = Math.min(...peers.map((item) => item.z));
  if (actor.z >= top && actor.z > bottom) return "In front. This person covers anyone they overlap.";
  if (actor.z <= bottom && actor.z < top) return "Behind. Anyone overlapping this person covers them.";
  return "Between the others. Overlap is the only place this shows.";
}

function UserFigureControls({ actor }: { actor: Actor }) {
  const yours = useUserLibrary();
  const personId = actor.characterId.startsWith("user:") ? actor.characterId.slice(5) : "";
  const mine = yours.filter((item) => item.kind !== "background" && item.kind !== "prop" && (item.id === personId || item.ownerId === personId || item.id === actor.artId));
  const name = userAsset(actor.artId ?? personId)?.name ?? "Your character";
  return (
    <div className="mt-2 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{name}</p>
        <button type="button" onClick={() => useStudio.getState().removeActor()} className="h-8 rounded-full border border-line px-2 text-xs">Remove</button>
      </div>
      <p className="text-xs text-muted">Your drawing. Add outfits, expressions, or poses from the tray while this person is selected. They stay in this browser.</p>
      {mine.length ? (
        <div className="grid grid-cols-3 gap-1">
          {mine.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => useStudio.getState().patchActor({ artId: item.id })}
              className={`overflow-hidden rounded-md border bg-paper-2 ${actor.artId === item.id ? "border-ink" : "border-line"}`}
            >
              <img src={item.src} alt="" className="h-16 w-full object-contain" />
              <span className="block truncate px-0.5 py-1 text-[11px]">{item.kind === "character" ? "Base" : item.name}</span>
            </button>
          ))}
        </div>
      ) : null}
      <button type="button" onClick={() => useStudio.getState().faceEachOther()} className="h-11 rounded-md border border-line text-sm">Face each other</button>
      <button type="button" onClick={() => useStudio.getState().patchActor({ flip: !actor.flip })} className="h-11 rounded-md border border-line text-sm">Flip</button>
      <label className="text-xs text-muted">
        Size
        <input
          type="range"
          min={0.65}
          max={1.35}
          step={0.01}
          value={actor.scale}
          onChange={(event) => useStudio.getState().patchActor({ scale: Number(event.target.value) })}
          className="mt-1 w-full accent-vermilion"
        />
      </label>
    </div>
  );
}

function FigureControls({ actor }: { actor: Actor }) {
  if (actor.characterId.startsWith("user:")) return <UserFigureControls actor={actor} />;
  const character = characterById(actor.characterId);
  const look = resolveCharacter(actor);
  const shot = actor.shot ?? "full";
  const faces = shot === "full" ? facesFor(actor.characterId, actor.outfitId, look.pose) : closeFaces();
  const moves: { id: MoveId; label: string }[] = [
    { id: "none", label: "None" },
    { id: "stand", label: "Still" },
    ...movesFor(actor.characterId, actor.outfitId)
      .filter((item) => item.id !== "stand")
      .map((item) => ({ id: item.id as MoveId, label: item.label })),
  ];
  const actions: { id: ActionId; label: string }[] = [{ id: "none", label: "None" }, ...actsFor(actor.characterId, actor.outfitId).filter((item) => !FIGHTS.some((fight) => fight.id === item.id)).map((item) => ({ id: item.id as ActionId, label: item.label }))];
  const fightItems = FIGHTS.map((act) => ({
    id: act.id,
    label: act.label,
    src: figureSrc(actor.characterId, character.outfits[0].id, act.id, "calm"),
    crop: "body" as const,
    on: look.action === act.id,
    pick: () => useStudio.getState().setAction(act.id as ActionId),
  }));
  return (
    <div className="mt-2 flex flex-col gap-3">
      {actor.artId ? (
        <button type="button" onClick={() => useStudio.getState().patchActor({ artId: null })} className="h-10 rounded-md border border-line text-sm">
          Use the built-in drawing again
        </button>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{character.name}</p>
        <button type="button" onClick={() => useStudio.getState().patchActor({ moodId: "none", moveId: "none", actionId: "none" })} className="h-8 rounded-full border border-line px-2 text-xs">
          Reset all
        </button>
      </div>
      <BeatRow label="Fight" items={fightItems} />
      <p className="text-xs text-muted">How close</p>
      <div className="grid grid-cols-3 gap-1">
        {(hasClose(actor.characterId) ? SHOTS : SHOTS.filter((item) => item.id === "full")).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => useStudio.getState().setShot(item.id)}
            className={`h-11 rounded-md border text-sm ${shot === item.id ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {shot !== "full" ? (
        <div>
          <p className="text-xs text-muted">Behind the close-up</p>
          <div className="mt-1 grid grid-cols-2 gap-1">
            <button type="button" onClick={() => { useStudio.getState().patchActor({ closeBg: "place" }); useStudio.getState().clearPlate(); }} className={`h-11 rounded-md border text-sm ${(actor.closeBg ?? "burst") === "place" ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}>Place</button>
            <button type="button" onClick={() => { useStudio.getState().patchActor({ closeBg: "burst" }); useStudio.getState().clearPlate(); }} className={`h-11 rounded-md border text-sm ${(actor.closeBg ?? "burst") !== "place" ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}>Burst</button>
          </div>
          <p className="mt-1 text-xs text-muted">{actor.closeBg === "place" ? "The location stays behind this shot." : `Burst: ${burstFor(actor.moodId, shot)?.label}. It follows the face.`}</p>
        </div>
      ) : null}
      <p className="text-xs text-muted">Clothes</p>
      <div className="grid grid-cols-2 gap-1">
        {character.outfits.map((outfit) => (
          <button
            key={outfit.id}
            type="button"
            onClick={() => useStudio.getState().patchActor({ outfitId: outfit.id })}
            className={`h-11 truncate rounded-sm border px-1 text-xs ${actor.outfitId === outfit.id ? "border-vermilion bg-paper-2" : "border-line"}`}
          >
            {outfit.name}
          </button>
        ))}
      </div>
      <BeatRow
        label="Face"
        items={faces.map((face) => ({
          id: face.id,
          label: face.label,
          src: shot === "full" ? figureSrc(actor.characterId, actor.outfitId, "stand", face.id) : closeSrc(actor.characterId, face.id),
          crop: "head" as const,
          on: look.mood === face.id,
          pick: () => useStudio.getState().setMood(face.id),
        }))}
      />
      <button type="button" onClick={() => useStudio.getState().setMood("none")} className="self-start text-xs text-muted">Reset face</button>
      <BeatRow
        label="Move"
        items={moves.map((move) => ({
          id: move.id,
          label: move.label,
          src: move.id === "none" || move.id === "stand" ? figureSrc(actor.characterId, actor.outfitId, "stand", "calm") : figureSrc(actor.characterId, actor.outfitId, move.id, "calm"),
          crop: "body" as const,
          on: look.move === move.id,
          pick: () => useStudio.getState().setMove(move.id),
        }))}
      />
      <button type="button" onClick={() => useStudio.getState().setMove("none")} className="self-start text-xs text-muted">Reset move</button>
      <BeatRow
        label="Action"
        items={actions.map((act) => ({
          id: act.id,
          label: act.label,
          src: act.id === "none" ? figureSrc(actor.characterId, actor.outfitId, look.move === "none" || look.move === "stand" ? "stand" : look.move, "calm") : figureSrc(actor.characterId, actor.outfitId, act.id, "calm"),
          crop: "body" as const,
          on: look.action === act.id,
          pick: () => useStudio.getState().setAction(act.id),
        }))}
      />
      <button type="button" onClick={() => useStudio.getState().setAction("none")} className="self-start text-xs text-muted">Reset action</button>
      <div className="rounded-xl border border-line bg-white px-3 py-2">
        <p className="text-[11px] tracking-wide text-muted uppercase">Current combination</p>
        <p className="text-sm font-medium">{look.summary}</p>
        <p className={`mt-1 text-xs ${look.note ? "text-vermilion" : "text-emerald-700"}`}>{look.note ?? "This drawing matches the selection."}</p>
      </div>
      <Swatches label="Hair" value={actor.hair} swatches={HAIR_SWATCHES} onPick={(hex) => useStudio.getState().patchActor({ hair: hex })} />
      <button type="button" onClick={() => useStudio.getState().patchActor({ hair: null })} className="self-start text-xs text-muted">Reset hair</button>
      <Swatches label="Clothes colour" value={actor.cloth} swatches={CLOTH_SWATCHES} onPick={(hex) => useStudio.getState().patchActor({ cloth: hex })} />
      <div className="rounded-xl border border-line bg-white px-3 py-2">
        <p className="text-[11px] tracking-wide text-muted uppercase">Wardrobe</p>
        <p className="text-sm">{wardrobeById(actor.outfitId)?.name ?? characterById(actor.characterId).outfits.find((item) => item.id === actor.outfitId)?.name ?? "Own clothes"}</p>
        <p className="text-[11px] text-muted">{characterById(actor.characterId).name}'s wardrobe{wardrobeById(actor.outfitId) ? ` · ${categoryLabel(wardrobeById(actor.outfitId)!.category)}` : ""}</p>
        {actor.pieces && Object.values(actor.pieces).some(Boolean) ? (
          <p className="mt-1 text-[11px] text-muted">{Object.entries(actor.pieces).filter(([, value]) => value).map(([slot, id]) => `${slot}: ${wardrobeById(id ?? "")?.name ?? id}`).join(" · ")}</p>
        ) : null}
        <button type="button" onClick={() => useStudio.getState().patchActor({ outfitId: defaultOutfitId(actor.characterId), pieces: {}, cloth: null })} className="mt-2 text-xs text-muted">Reset clothes</button>
      </div>
      <label className="text-xs text-muted">
        Size
        <input
          type="range"
          min={0.65}
          max={1.35}
          step={0.01}
          value={actor.scale}
          onChange={(event) => useStudio.getState().patchActor({ scale: Number(event.target.value) })}
          className="mt-1 w-full accent-vermilion"
          suppressHydrationWarning
        />
      </label>
      <p className="text-xs text-muted">{layerNote(actor)}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => useStudio.getState().faceEachOther()} className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-panel px-3 text-sm">
          Face each other
        </button>
        <button type="button" onClick={() => useStudio.getState().patchActor({ flip: !actor.flip })} className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-panel px-3 text-sm">
          <FlipHorizontal2 className="size-4" /> Flip
        </button>
        <button type="button" onClick={() => useStudio.getState().orderActor(1)} className="inline-flex h-11 items-center gap-1 rounded-md border border-line bg-panel px-3 text-sm">
          <ChevronUp className="size-4" /> In front
        </button>
        <button type="button" onClick={() => useStudio.getState().orderActor(-1)} className="inline-flex h-11 items-center gap-1 rounded-md border border-line bg-panel px-3 text-sm">
          <ChevronDown className="size-4" /> Behind
        </button>
        <button type="button" onClick={() => useStudio.getState().removeActor()} className="inline-flex h-11 items-center gap-2 rounded-md border border-line px-3 text-sm text-vermilion">
          <Trash2 className="size-4" /> Remove
        </button>
      </div>
    </div>
  );
}

function BubbleControls({ bubble }: { bubble: Bubble }) {
  const panel = useStudio((s) => s.project.panels.find((item) => item.bubbles.some((line) => line.id === bubble.id)));
  return (
    <div className="mt-2 flex min-w-0 flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        {BUBBLE_KINDS.map((kind) => (
          <button
            key={kind.id}
            type="button"
            onClick={() => useStudio.getState().patchBubble({ kind: kind.id })}
            className={`h-11 rounded-md border text-sm ${bubble.kind === kind.id ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
          >
            {kind.label}
          </button>
        ))}
      </div>
      <label className="text-xs text-muted">
        Points at
        <select
          aria-label="Speaker"
          value={bubble.speakerId ?? ""}
          onChange={(event) => useStudio.getState().patchBubble({ speakerId: event.target.value || undefined })}
          className="mt-1 h-11 w-full rounded-md border border-line bg-panel px-2 text-sm text-ink"
        >
          <option value="">No one</option>
          {panel?.actors.map((actor) => (
            <option key={actor.id} value={actor.id}>
              {characterById(actor.characterId).name}
            </option>
          ))}
        </select>
      </label>
      <textarea
        aria-label="Line text"
        value={bubble.text}
        onChange={(event) => useStudio.getState().patchBubble({ text: event.target.value })}
        rows={4}
        className="box-border w-full max-w-full resize-none overflow-y-auto break-words rounded-md border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-ink"
      />
      <p className="text-xs text-muted">The tail follows the person this line points at. Drag the bubble to place it.</p>
      <button type="button" onClick={() => useStudio.getState().removeBubble()} className="inline-flex h-11 items-center gap-2 text-sm text-vermilion">
        <Trash2 className="size-4" /> Remove line
      </button>
    </div>
  );
}

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 rounded-md border px-3 text-sm ${on ? "border-ink bg-ink text-paper" : "border-line bg-panel"}`}
    >
      {label}
    </button>
  );
}

function Swatches({
  label,
  value,
  swatches,
  onPick,
}: {
  label: string;
  value: string | null;
  swatches: { id: string; hex: string | null; label: string }[];
  onPick: (hex: string | null) => void;
}) {
  const current = swatches.find((item) => item.hex === value) ?? swatches[0];
  return (
    <div>
      <p className="text-xs text-muted">
        {label} · {current.label}
      </p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {swatches.map((swatch) => {
          const on = swatch.hex === value;
          return (
            <button
              key={swatch.id}
              type="button"
              aria-label={`${label} ${swatch.label}`}
              onClick={() => onPick(swatch.hex)}
              className={`h-11 w-11 rounded-full border ${on ? "border-vermilion ring-2 ring-vermilion" : "border-line"}`}
              style={{
                background: swatch.hex ?? "conic-gradient(#1c1917 0 25%, #f3ede4 0 50%, #1c1917 0 75%, #f3ede4 0)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function WeatherIcon({ id }: { id: WeatherId }) {
  if (id === "clear") return <Sun className="size-4" />;
  if (id === "cloud") return <Cloud className="size-4" />;
  if (id === "rain") return <CloudRain className="size-4" />;
  return <Moon className="size-4" />;
}
