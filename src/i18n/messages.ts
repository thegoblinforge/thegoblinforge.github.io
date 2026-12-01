import type { Locale } from "./locale";

// Brand words (The Goblin Forge, craft, craftsman) stay English in every language.
const es = {
  languageName: "Español",
  dateTag: "es-419",
  ogLocale: "es_419",
  description:
    "Un taller de un solo craftsman para proyectos personales de software.",
  skipToContent: "Saltar al contenido",
  madeBy: "hecho por",
  status: {
    active: "Activo",
    wip: "En construcción",
    archived: "Archivado",
  },
  home: {
    intro:
      "thegoblinforge es donde publico lo que construyo en mi tiempo libre: un producto de chatbot, un plugin para Claude Code y lo que venga después. Cada uno es un craft.",
    seeCrafts: "Ver los crafts",
    meetCraftsman: "Conoce al craftsman",
    heroAlt:
      "Un goblin herrero en pixel art martillando una hoja al rojo vivo en una forja en el bosque",
    craftsEyebrow: "Desde el yunque",
    about: "Ver perfil →",
  },
  craft: {
    view: "Ver craft",
    visitLive: "Visitar sitio ↗",
    viewSource: "Ver código ↗",
    started: "Inicio",
    tags: "Etiquetas",
    onThisPage: "En esta página",
    next: "Siguiente craft",
  },
  craftsmanTitle: "El Craftsman",
  notFound: {
    title: "Página no encontrada",
    description: "Esta página no existe.",
    heading: "Nada en este yunque",
    imageAlt:
      "Un goblin desconcertado en pixel art sostiene un mapa junto a un letrero de madera que dice 404",
    back: "Volver a los crafts",
  },
};

export type Messages = typeof es;

const en: Messages = {
  languageName: "English",
  dateTag: "en-US",
  ogLocale: "en_US",
  description: "A one-craftsman workshop for software side projects.",
  skipToContent: "Skip to content",
  madeBy: "made by",
  status: {
    active: "Active",
    wip: "Work in progress",
    archived: "Archived",
  },
  home: {
    intro:
      "thegoblinforge is where I publish what I build in my own time: a chatbot product, a Claude Code plugin, and whatever comes next. Each one is a craft.",
    seeCrafts: "See the crafts",
    meetCraftsman: "Meet the craftsman",
    heroAlt:
      "A pixel art goblin blacksmith hammering a glowing blade in a forest forge",
    craftsEyebrow: "From the anvil",
    about: "About →",
  },
  craft: {
    view: "View craft",
    visitLive: "Visit live ↗",
    viewSource: "View source ↗",
    started: "Started",
    tags: "Tags",
    onThisPage: "On this page",
    next: "Next craft",
  },
  craftsmanTitle: "The Craftsman",
  notFound: {
    title: "Page not found",
    description: "This page does not exist.",
    heading: "Nothing on this anvil",
    imageAlt:
      "A puzzled pixel art goblin holding a map beside a wooden signpost that reads 404",
    back: "Back to the crafts",
  },
};

export const MESSAGES = { es, en } satisfies Record<Locale, Messages>;
