import { localePath, splitPath } from "./locale";
import { MESSAGES } from "./messages";

export function pageI18n(url: URL) {
  const { locale, path } = splitPath(url.pathname);
  return {
    locale,
    path,
    t: MESSAGES[locale],
    href: (target: string) => localePath(locale, target),
  };
}
