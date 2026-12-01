import { getEntry } from "astro:content";
import type { Locale } from "../i18n/locale";

export async function getCraftsman(locale: Locale) {
  const profile = await getEntry("craftsman", "profile");
  const page = await getEntry("craftsmanPages", locale);
  if (!profile || !page) {
    throw new Error(
      `Missing src/content/craftsman/profile.yaml or ${locale}.md`,
    );
  }
  return { data: { ...profile.data, ...page.data }, page };
}
