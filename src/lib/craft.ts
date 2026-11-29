import { getCollection, type CollectionEntry } from "astro:content";

export type Craft = CollectionEntry<"crafts">;

export const STATUS = {
  active: { label: "Active", dot: "status-success" },
  wip: { label: "Work in progress", dot: "status-warning" },
  archived: { label: "Archived", dot: "status-neutral" },
} satisfies Record<Craft["data"]["status"], { label: string; dot: string }>;

export const toneStyle = (craft: Craft) =>
  `--tone: var(--color-${craft.data.accent})`;

export async function getCrafts(): Promise<Craft[]> {
  const crafts = await getCollection("crafts");
  return crafts.sort((a, b) => {
    if (a.data.featured !== b.data.featured) return a.data.featured ? -1 : 1;
    return b.data.startedAt.getTime() - a.data.startedAt.getTime();
  });
}

// Frontmatter dates parse as UTC midnight, so formatting in local time can shift the month.
const monthYear = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  timeZone: "UTC",
});

export const formatMonth = (date: Date) => monthYear.format(date);
