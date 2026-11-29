export type Slice = { x: number; y: number; w: number; h: number };

export type LayoutNode =
  | { t: "panel"; id: string }
  | { t: "stack"; children: LayoutNode[] }
  | { t: "cut"; axis: "v" | "h"; children: LayoutNode[] };

export const FULL_SLICE: Slice = { x: 0, y: 0, w: 1, h: 1 };

export function pageLayout(layout: LayoutNode | undefined, panelIds: string[]): LayoutNode {
  if (layout) return layout;
  return { t: "stack", children: panelIds.map((id) => ({ t: "panel", id })) };
}

export function cutPanel(layout: LayoutNode, panelId: string, axis: "v" | "h", newId: string): LayoutNode {
  return mapNode(layout, (node) => {
    if (node.t !== "panel" || node.id !== panelId) return node;
    return { t: "cut", axis, children: [node, { t: "panel", id: newId }] };
  });
}

export function dropPanel(layout: LayoutNode, panelId: string): LayoutNode {
  const next = strip(layout, panelId) ?? { t: "stack", children: [] };
  return next.t === "stack" ? next : { t: "stack", children: [next] };
}

export function appendPanel(layout: LayoutNode, panelId: string): LayoutNode {
  const root = layout.t === "stack" ? layout : { t: "stack" as const, children: [layout] };
  return { ...root, children: [...root.children, { t: "panel", id: panelId }] };
}

function mapNode(node: LayoutNode, fn: (node: LayoutNode) => LayoutNode): LayoutNode {
  if (node.t === "panel") return fn(node);
  return { ...node, children: node.children.map((child) => mapNode(child, fn)) };
}

function strip(node: LayoutNode, panelId: string): LayoutNode | null {
  if (node.t === "panel") return node.id === panelId ? null : node;
  const children = node.children.map((child) => strip(child, panelId)).filter((child): child is LayoutNode => Boolean(child));
  if (children.length === 0) return null;
  if (children.length === 1 && node.t === "cut") return children[0];
  return { ...node, children };
}
