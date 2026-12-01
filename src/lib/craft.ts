import { getCollection, type CollectionEntry } from "astro:content";
import { LOCALES, type Locale } from "../i18n/locale";
import { MESSAGES } from "../i18n/messages";

export interface Craft {
  id: string;
  data: CollectionEntry<"crafts">["data"] &
    CollectionEntry<"craftPages">["data"];
  page: CollectionEntry<"craftPages">;
}

export const STATUS_DOT = {
  active: "status-success",
  wip: "status-warning",
  archived: "status-neutral",
} satisfies Record<Craft["data"]["status"], string>;

export const toneStyle = (craft: Craft) =>
  `--tone: var(--color-${craft.data.accent})`;

export async function getCrafts(locale: Locale): Promise<Craft[]> {
  const facts = await getCollection("crafts");
  const pages = await getCollection("craftPages");

  const expected = new Set(
    facts.flatMap(({ id }) => LOCALES.map((l) => `${id}/${l}`)),
  );
  const stray = pages.filter((page) => !expected.has(page.id));
  if (stray.length > 0) {
    throw new Error(
      `Craft text without a matching craft.yaml and language: ${stray.map((page) => page.filePath).join(", ")}`,
    );
  }

  const crafts = facts.map(({ id, data }) => {
    const page = pages.find((entry) => entry.id === `${id}/${locale}`);
    if (!page) {
      throw new Error(`Missing src/content/crafts/${id}/${locale}.md or .mdx`);
    }
    return { id, data: { ...data, ...page.data }, page };
  });

  return crafts.sort((a, b) => {
    if (a.data.featured !== b.data.featured) return a.data.featured ? -1 : 1;
    return b.data.startedAt.getTime() - a.data.startedAt.getTime();
  });
}

// Frontmatter dates parse as UTC midnight, so formatting in local time can shift the month.
export const formatMonth = (date: Date, locale: Locale) =>
  new Intl.DateTimeFormat(MESSAGES[locale].dateTag, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
