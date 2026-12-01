export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

const prefix = (locale: Locale) =>
  locale === DEFAULT_LOCALE ? "" : `/${locale}`;

/** `path` has no language prefix, such as "/craftsman" or "/#crafts". */
export const localePath = (locale: Locale, path: string) =>
  `${prefix(locale)}${path}`;

/** The URL alone decides the language of a page. */
export function splitPath(pathname: string): { locale: Locale; path: string } {
  const first = pathname.split("/")[1];
  const locale = LOCALES.find((l) => l === first) ?? DEFAULT_LOCALE;
  return { locale, path: pathname.slice(prefix(locale).length) || "/" };
}

export const localeParam = (locale: Locale) =>
  locale === DEFAULT_LOCALE ? undefined : locale;

export const localeStaticPaths = () =>
  LOCALES.map((locale) => ({ params: { locale: localeParam(locale) } }));
