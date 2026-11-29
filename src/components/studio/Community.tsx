import { useMemo, useState } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { UserButton } from "@/lib/auth/gates";
import { AccountAuth } from "@/components/studio/AccountAuth";
import {
  Bell,
  BookOpen,
  Bookmark,
  Calendar,
  Compass,
  Crown,
  Eye,
  Heart,
  HelpCircle,
  Mail,
  Search,
  Sparkles,
  Star,
  UserRound,
  Users,
} from "lucide-react";

export type ShelfStory = {
  id: string;
  title: string;
  creator: string;
  handle: string;
  genres: string[];
  pages: number;
  reads: string;
  likes: string;
  blurb: string;
  cover: string;
  trend?: string;
  progress?: number;
};

export const SHELF: ShelfStory[] = [
  {
    id: "rooftop",
    title: "The Rooftop Promise",
    creator: "Hana Kaze",
    handle: "@hanakaze",
    genres: ["Romance", "School"],
    pages: 12,
    reads: "56.3K",
    likes: "3,219",
    blurb: "A quiet story of friendship, change, and a promise made on a school rooftop.",
    cover: "/community/rooftop.jpg?v=3",
    trend: "+78%",
    progress: 67,
  },
  {
    id: "semester",
    title: "A New Semester",
    creator: "Lala_M",
    handle: "@lalam",
    genres: ["School Life", "Slice of Life"],
    pages: 8,
    reads: "24.7K",
    likes: "1,082",
    blurb: "New classes, new friends, and a fresh start full of small, unexpected changes.",
    cover: "/community/school.jpg?v=3",
    trend: "+56%",
    progress: 38,
  },
  {
    id: "crown",
    title: "Crown of Ashes",
    creator: "RivenStory",
    handle: "@rivenstory",
    genres: ["Fantasy", "Drama"],
    pages: 24,
    reads: "11.2K",
    likes: "1,083",
    blurb: "A reluctant heir, a lost kingdom, and the choice between duty and freedom.",
    cover: "/community/crown.jpg?v=3",
    trend: "+37%",
    progress: 42,
  },
  {
    id: "festival",
    title: "Summer Festival",
    creator: "SoraWrite",
    handle: "@sorawrite",
    genres: ["Romance", "Slice of Life"],
    pages: 16,
    reads: "36.1K",
    likes: "2,407",
    blurb: "A summer night, a school festival, and feelings that are finally hard to hide.",
    cover: "/community/festival.jpg?v=3",
    trend: "+32%",
  },
  {
    id: "waltz",
    title: "The Hollow Waltz",
    creator: "MiraEcho",
    handle: "@miraecho",
    genres: ["Mystery", "Romance"],
    pages: 16,
    reads: "2.3K",
    likes: "412",
    blurb: "A masked night, a missing heir, and a dance that does not end when the music does.",
    cover: "/community/waltz.jpg?v=3",
    trend: "+49%",
  },
  {
    id: "ember",
    title: "The Ember Wanderer",
    creator: "RuneLeaf",
    handle: "@runeleaf",
    genres: ["Adventure", "Fantasy"],
    pages: 22,
    reads: "18.9K",
    likes: "1,540",
    blurb: "A traveler with a satchel, a castle on a hill, and a road that keeps going.",
    cover: "/community/ember.jpg?v=3",
    trend: "+56%",
  },
];

const GENRES = [
  ["Romance", "bg-[#fff1ea] text-vermilion"],
  ["School Life", "bg-[#f3eefc] text-[#6b4ea2]"],
  ["Fantasy", "bg-[#efe8ff] text-[#6b4ea2]"],
  ["Drama", "bg-[#fff0ea] text-[#c45a3a]"],
  ["Adventure", "bg-[#fff6e8] text-[#b56a1a]"],
  ["Mystery", "bg-[#f1eef8] text-[#5b4d7a]"],
  ["Historical", "bg-[#f7f1e6] text-[#8a6a3b]"],
];

const CREATORS = [
  { name: "Hana Kaze", meta: "12 stories · 128.4K reads", avatar: "/community/hana.jpg?v=3" },
  { name: "Lala_M", meta: "8 stories · 47.2K reads", avatar: "/community/lala.jpg?v=3" },
  { name: "RivenStory", meta: "6 stories · 32.8K reads", avatar: "/community/riven.jpg?v=3" },
];

function StoryCard({ story, onOpen }: { story: ShelfStory; onOpen: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(story.id)} className="group w-full rounded-2xl border border-[#eadfd4] bg-white p-2 text-left">
      <div className="relative overflow-hidden rounded-xl">
        <img src={story.cover} alt="" className="h-28 w-full object-cover" />
        <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-lg bg-white/90 text-ink-soft">
          <Bookmark className="size-3.5" />
        </span>
      </div>
      <p className="mt-2 truncate text-sm font-medium">{story.title}</p>
      <p className="truncate text-[11px] text-muted">{story.genres.join("  ·  ")}</p>
      <p className="mt-1 text-[11px] text-muted">
        {story.pages} pages · {story.reads} reads
      </p>
      <p className="mt-1 truncate text-[11px] text-ink-soft">@{story.creator.replace(" ", "")}</p>
    </button>
  );
}

export function DiscoverScreen({ onCreate, onRead }: { onCreate: () => void; onRead: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const stories = useMemo(
    () =>
      SHELF.filter((story) => {
        const hay = `${story.title} ${story.creator} ${story.genres.join(" ")}`.toLowerCase();
        return (!query || hay.includes(query.toLowerCase())) && (!genre || story.genres.some((item) => item.toLowerCase().includes(genre.toLowerCase())));
      }),
    [query, genre],
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee]">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-[#eadfd4] bg-[#fbf7f3] px-4 py-3">
        <h1 className="font-display text-2xl">Featured Stories</h1>
        <label className="ml-auto flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#eadfd4] bg-white px-3 md:max-w-md">
          <Search className="size-4 text-muted" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, creators, or tags..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </label>
        <button type="button" className="grid size-10 place-items-center rounded-xl border border-[#eadfd4] bg-white"><Bell className="size-4" /></button>
        <button type="button" className="grid size-10 place-items-center rounded-xl border border-[#eadfd4] bg-white"><HelpCircle className="size-4" /></button>
        <img src="/community/hana.jpg?v=3" alt="" className="size-10 rounded-full object-cover" />
        <button type="button" onClick={onCreate} className="flex h-10 items-center gap-2 rounded-xl bg-vermilion px-3 text-sm font-medium text-white">
          <PenIcon /> Create Story
        </button>
      </header>

      <div className="px-4 py-4">
        <section className="relative overflow-hidden rounded-3xl border border-[#eadfd4] bg-[#fff8f3]">
          <img src="/community/hero.jpg?v=3" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f3] via-[#fff8f3]/85 to-transparent" />
          <div className="relative max-w-xl p-6">
            <p className="flex items-center gap-1 text-sm text-vermilion"><Sparkles className="size-4" /> Discover Stories on Light Nov Toons</p>
            <h2 className="font-display mt-1 text-4xl leading-tight">Read Original Stories Created by Light Nov Toons Creators</h2>
            <p className="mt-2 text-sm text-ink-soft">Explore a growing world of stories — from heartfelt school life to epic fantasy adventures, all created and published by creators on Light Nov Toons.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => onRead(stories[0]?.id ?? "rooftop")} className="flex h-11 items-center gap-2 rounded-xl bg-vermilion px-4 text-sm font-medium text-white"><BookOpen className="size-4" /> Start Reading</button>
              <button type="button" onClick={() => setGenre("Fantasy")} className="h-11 rounded-xl border border-line bg-white px-4 text-sm">Browse Genres</button>
            </div>
          </div>
        </section>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-sm font-medium"><Compass className="size-4" /> Browse by Genre</span>
          {GENRES.map(([label, tone]) => (
            <button key={label} type="button" onClick={() => setGenre(genre === label ? null : label)} className={`h-8 rounded-full px-3 text-xs ${genre === label ? "bg-vermilion text-white" : tone}`}>{label}</button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-[1.6fr_0.6fr]">
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-1 text-sm font-medium"><Crown className="size-4 text-vermilion" /> Featured Stories</h3>
                <p className="text-xs text-muted">Handpicked stories from Light Nov Toons' community of creators.</p>
              </div>
              <button type="button" className="text-xs text-vermilion">View All Featured →</button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
              {stories.map((story) => (
                <StoryCard key={story.id} story={story} onOpen={onRead} />
              ))}
              {stories.length === 0 ? <p className="col-span-full py-8 text-center text-sm text-muted">No stories match that search.</p> : null}
            </div>
          </section>

          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h3 className="flex items-center gap-1 text-sm font-medium"><Heart className="size-4 text-vermilion" /> Reader Favourites</h3>
            <p className="text-xs text-muted">The most loved stories by readers on Light Nov Toons.</p>
            <div className="mt-3 flex flex-col gap-2">
              {SHELF.slice(0, 3).map((story, index) => (
                <button key={story.id} type="button" onClick={() => onRead(story.id)} className="flex items-center gap-+2 gap-2 rounded-xl p-1 text-left">
                  <span className="w-4 text-xs text-vermilion">{index + 1}</span>
                  <img src={story.cover} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{story.title}</span>
                    <span className="block text-[11px] text-muted">{story.reads} reads · {story.likes}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_0.6fr]">
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Trending Now</h3>
              <span className="text-xs text-muted">Stories gaining the most readers this week.</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
              {SHELF.slice(0, 5).map((story) => (
                <button key={story.id} type="button" onClick={() => onRead(story.id)} className="text-left">
                  <img src={story.cover} alt="" className="h-20 w-full rounded-xl object-cover" />
                  <p className="mt-1 truncate text-sm font-medium">{story.title}</p>
                  <p className="text-[11px] text-muted">{story.reads} reads</p>
                  <p className="text-[11px] text-emerald-700">{story.trend} reads</p>
                </button>
              ))}
            </div>
            <h3 className="mt-5 text-sm font-medium">Continue Reading</h3>
            <p className="text-xs text-muted">Pick up where you left off.</p>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              {SHELF.filter((story) => story.progress).map((story) => (
                <button key={story.id} type="button" onClick={() => onRead(story.id)} className="flex items-center gap-2 rounded-2xl border border-[#eadfd4] p-2 text-left">
                  <img src={story.cover} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{story.title}</span>
                    <span className="block text-[11px] text-muted">Page {Math.max(1, Math.round((story.progress ?? 0) / 100 * story.pages))} of {story.pages}</span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#f3e7dc]">
                      <span className="block h-full bg-vermilion" style={{ width: `${story.progress}%` }} />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h3 className="text-sm font-medium">Top Creators</h3>
            <p className="text-xs text-muted">Creators with the most reader love and engagement.</p>
            <div className="mt-3 flex flex-col gap-2">
              {CREATORS.map((creator, index) => (
                <div key={creator.name} className="flex items-center gap-2">
                  <span className="w-4 text-xs text-vermilion">{index + 1}</span>
                  <img src={creator.avatar} alt="" className="size-10 rounded-full object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{creator.name}</span>
                    <span className="block text-[11px] text-muted">{creator.meta}</span>
                  </span>
                  <button type="button" className="h-8 rounded-full border border-line px-2 text-xs">Follow</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function PenIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function ReaderScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const story = SHELF.find((item) => item.id === id) ?? SHELF[0];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee] px-4 py-4">
      <button type="button" onClick={onBack} className="h-9 rounded-xl border border-line bg-white px-3 text-sm">Back to featured</button>
      <div className="mt-3 grid gap-3 lg:grid-cols-[0.7fr_1.3fr]">
        <img src={story.cover} alt="" className="h-64 w-full rounded-3xl object-cover" />
        <div className="rounded-3xl border border-[#eadfd4] bg-white p-5">
          <p className="text-xs text-vermilion">{story.genres.join(" · ")}</p>
          <h1 className="font-display mt-1 text-4xl">{story.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">{story.creator} · {story.pages} pages · {story.reads} reads</p>
          <p className="mt-3 max-w-xl text-sm">{story.blurb}</p>
          <p className="mt-3 text-xs text-muted">This is the public reader. A real published episode will fill these pages once accounts save stories to the vault.</p>
          <button type="button" className="mt-4 h-11 rounded-xl bg-vermilion px-4 text-sm font-medium text-white">Start episode 1</button>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {[1, 2, 3].map((page) => (
          <img key={page} src={story.cover} alt="" className="mx-auto w-full max-w-3xl rounded-2xl border border-[#eadfd4] object-cover" />
        ))}
      </div>
    </div>
  );
}

export function AccountScreen({ onCreate, plan, onBilling }: { onCreate: () => void; plan: "free" | "pro" | "unknown"; onBilling: () => void }) {
  const [tab, setTab] = useState("overview");
  const [publicProfile, setPublicProfile] = useState(true);
  const { user, isPending } = useCurrentUserState();
  if (isPending) {
    return <div className="grid min-h-0 flex-1 place-items-center bg-[#f7f3ee] text-sm text-muted">Checking your account…</div>;
  }
  if (!user) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee] px-4 py-8">
        <AccountAuth />
      </div>
    );
  }
  const name = user.displayName || "Creator";
  const email = user.primaryEmail || "No email on this account";
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f3ee]">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-[#eadfd4] bg-[#fbf7f3] px-4 py-3">
        <h1 className="font-display text-2xl">My Account</h1>
        <button type="button" className="ml-auto grid size-10 place-items-center rounded-xl border border-[#eadfd4] bg-white"><Bell className="size-4" /></button>
        <button type="button" className="grid size-10 place-items-center rounded-xl border border-[#eadfd4] bg-white"><HelpCircle className="size-4" /></button>
        {user.profileImageUrl ? (
          <img src={user.profileImageUrl} alt="" className="size-10 rounded-full object-cover" />
        ) : (
          <span className="grid size-10 place-items-center rounded-full bg-vermilion text-sm font-medium text-white">{name.charAt(0).toUpperCase()}</span>
        )}
      </header>
      <div className="px-4 py-4">
        <section className="relative overflow-hidden rounded-3xl border border-[#eadfd4] bg-white">
          <img src="/community/hero.jpg?v=3" alt="" className="h-28 w-full object-cover" />
          <div className="grid gap-3 p-4 md:grid-cols-[auto_1fr_auto]">
            {user.profileImageUrl ? (
              <img src={user.profileImageUrl} alt="" className="-mt-14 size-24 rounded-2xl border-4 border-white object-cover" />
            ) : (
              <span className="-mt-14 grid size-24 place-items-center rounded-2xl border-4 border-white bg-vermilion font-display text-4xl text-white">{name.charAt(0).toUpperCase()}</span>
            )}
            <div>
              <h2 className="font-display flex items-center gap-2 text-3xl">{name} <span className="rounded-full bg-[#fff1ea] px-2 py-0.5 text-xs text-vermilion">Creator</span></h2>
              <p className="text-sm text-muted">{email}</p>
              <p className="mt-1 text-sm">Your studio account. Stories, the creator plan, and public assets stay with this sign-in.</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted"><Calendar className="size-3" /> Member since Mar 20, 2024</p>
            </div>
            <div className="flex flex-col gap-2">
              <UserButton />
              <button type="button" onClick={onBilling} className="h-9 rounded-xl border border-line bg-white text-sm">Billing / Plan</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 px-4 pb-4 md:grid-cols-7">
            {[
              ["12", "Published Stories"],
              ["6", "Drafts"],
              ["4,830", "Followers"],
              ["312", "Following"],
              ["128,430", "Total Reads"],
              ["57", "Saved Stories"],
              ["3,219", "Likes"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-[#eadfd4] bg-[#fbf7f3] p-3">
                <p className="font-display text-xl">{value}</p>
                <p className="text-[11px] text-muted">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-3 flex flex-wrap gap-1 rounded-2xl border border-[#eadfd4] bg-white p-1">
          {["Overview", "Stories", "Bookmarks", "Followers", "Following", "Account Settings"].map((item) => (
            <button key={item} type="button" onClick={() => setTab(item.toLowerCase())} className={`h-9 rounded-xl px-3 text-sm ${tab === item.toLowerCase() ? "bg-vermilion text-white" : "text-ink-soft"}`}>{item}</button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 xl:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h3 className="text-sm font-medium">My Stories</h3>
            <div className="mt-3 flex flex-col gap-2">
              {SHELF.slice(0, 4).map((story, index) => (
                <div key={story.id} className="flex items-center gap-3 rounded-2xl border border-[#eadfd4] p-2">
                  <img src={story.cover} alt="" className="h-16 w-24 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{story.title}</p>
                    <p className="truncate text-xs text-muted">{story.blurb}</p>
                    <p className="mt-1 text-[11px] text-muted">{story.pages} pages · {story.reads} reads</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[11px] ${index === 2 ? "bg-[#fff6e8] text-[#b56a1a]" : index === 3 ? "bg-[#eef3ff] text-[#3d5a80]" : "bg-[#eef8f1] text-emerald-700"}`}>
                    {index === 2 ? "Draft" : index === 3 ? "In Progress" : "Published"}
                  </span>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h3 className="text-sm font-medium">Creator Insights</h3>
            <p className="text-xs text-muted">Last 30 Days</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                ["24,680", "Total Views", "+18%"],
                ["78%", "Completion Rate", "+6 pp"],
                ["2,140", "New Followers", "+22%"],
                ["658", "Likes", "+15%"],
              ].map(([value, label, delta]) => (
                <div key={label} className="rounded-2xl bg-[#fbf7f3] p-3">
                  <p className="font-display text-xl">{value}</p>
                  <p className="text-xs text-muted">{label}</p>
                  <p className="text-[11px] text-emerald-700">{delta}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#eadfd4] p-2">
              <img src="/community/rooftop.jpg?v=3" alt="" className="h-14 w-20 rounded-xl object-cover" />
              <div>
                <p className="text-[11px] text-vermilion">Most-Read Story</p>
                <p className="text-sm font-medium">The Rooftop Promise</p>
                <p className="text-[11px] text-muted">56,320 reads</p>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-3 grid gap-3 xl:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-3xl border border-[#eadfd4] bg-white p-4">
            <h3 className="text-sm font-medium">Profile & Preferences</h3>
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#eadfd4] p-3">
              <div>
                <p className="text-sm font-medium">Public Profile</p>
                <p className="text-xs text-muted">Make your profile and stories discoverable on Light Nov Toons.</p>
              </div>
              <button type="button" onClick={() => setPublicProfile((on) => !on)} className={`h-6 w-11 rounded-full p-0.5 ${publicProfile ? "bg-vermilion" : "bg-[#eadfd4]"}`}>
                <span className={`block size-5 rounded-full bg-white transition ${publicProfile ? "translate-x-5" : ""}`} />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-2xl border border-[#eadfd4] p-3">
              <div>
                <p className="flex items-center gap-1 text-sm font-medium"><Mail className="size-3.5" /> Email</p>
                <p className="text-xs text-muted">{email}</p>
              </div>
              <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" disabled>On this account</button>
            </div>
            <div className="mt-2 rounded-2xl border border-[#eadfd4] p-3">
              <p className="text-sm font-medium">Sign-in</p>
              <p className="text-xs text-muted">This account can use email, Google, or X. Signing in with another method opens that account.</p>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-2xl border border-[#eadfd4] p-3">
              <div>
                <p className="flex items-center gap-1 text-sm font-medium"><Crown className="size-3.5 text-vermilion" /> Creator Plan</p>
                <p className="text-xs text-muted">{plan === "pro" ? "Creator Pro is on. Paid through Paystack." : plan === "unknown" ? "Checking your plan…" : "Free. Creator Pro is R149 a month with Paystack."}</p>
              </div>
              <button type="button" onClick={onBilling} className="h-8 rounded-lg border border-line px-2 text-xs">{plan === "pro" ? "Manage plan" : "See plan"}</button>
            </div>
          </section>
          <section className="rounded-3xl border border-[#eadfd4] bg-[#fff8f3] p-4">
            <h3 className="text-sm font-medium">Recent Activity</h3>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              {[
                ["1,240 readers liked The Rooftop Promise", "2 hours ago"],
                ["You gained 86 new followers", "5 hours ago"],
                ["A New Semester reached 20,000 reads", "1 day ago"],
                ["You published The Rooftop Promise", "3 days ago"],
              ].map(([text, when]) => (
                <div key={text} className="flex items-start justify-between gap-2 rounded-xl bg-white p-2">
                  <span>{text}</span>
                  <span className="shrink-0 text-[11px] text-muted">{when}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-2xl bg-white p-4">
              <p className="flex items-center gap-1 text-sm font-medium"><Star className="size-4 text-vermilion" /> {plan === "pro" ? "Creator Pro" : "Free plan"}</p>
              <p className="mt-1 text-sm">{plan === "pro" ? "Your own cast and public sharing are unlocked while the Paystack window is active. Turning the plan off stops the subscription and removes public assets." : "Ready-made characters and backgrounds are free. Your own art is R149 a month, paid with Paystack."}</p>
              <button type="button" onClick={onCreate} className="mt-3 h-10 rounded-xl bg-vermilion px-3 text-sm text-white">Create a story</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

void UserRound;
void Users;
void Eye;
void Bookmark;
