import { userAsset, userSrc } from "@/lib/studio/userLibrary";

export type StoryProp = {
  id: string;
  name: string;
  src: string;
};

export const PROPS: StoryProp[] = [
  { id: "cup", name: "Cup", src: "/props/cup.png" },
  { id: "book", name: "Book", src: "/props/book.png" },
  { id: "phone", name: "Phone", src: "/props/phone.png" },
  { id: "letter", name: "Letter", src: "/props/letter.png" },
  { id: "umbrella", name: "Umbrella", src: "/props/umbrella.png" },
  { id: "flower", name: "Flower", src: "/props/flower.png" },
  { id: "lantern", name: "Lantern", src: "/props/lantern.png" },
  { id: "bag", name: "Bag", src: "/props/bag.png" },
];

export function propById(id: string) {
  if (id.startsWith("user:")) {
    const asset = userAsset(id.slice(5));
    const src = userSrc(id.slice(5));
    if (!asset || !src) return null;
    return { id, name: asset.name, src };
  }
  return PROPS.find((item) => item.id === id) ?? null;
}
