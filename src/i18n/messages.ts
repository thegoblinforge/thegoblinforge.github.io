import type { Locale } from "./locale";

// "The Goblin Forge" is the brand name and stays in English in every language.
const es = {
  languageName: "Español",
  dateTag: "es-419",
  ogLocale: "es_419",
  description:
    "Un taller de un solo artesano para proyectos personales de software.",
  skipToContent: "Saltar al contenido",
  madeBy: "hecho por",
  lightTheme: "Tema claro",
  nav: { crafts: "Creaciones", craftsman: "Artesano" },
  craftCount: (count: number) =>
    `${count} ${count === 1 ? "creación" : "creaciones"}`,
  status: {
    active: "Activo",
    wip: "En construcción",
    archived: "Archivado",
  },
  home: {
    intro:
      "thegoblinforge es donde publico lo que construyo en mi tiempo libre: un producto de chatbot, un plugin para Claude Code y lo que venga después. Cada una es una creación.",
    seeCrafts: "Ver las creaciones",
    meetCraftsman: "Conoce al artesano",
    heroAlt:
      "Un goblin herrero en pixel art martillando una hoja al rojo vivo en una forja en el bosque",
    craftsEyebrow: "Desde el yunque",
    about: "Ver perfil →",
    savings: {
      eyebrow: "Autodiagnóstico gratis",
      title: "Te ayudamos a ahorrar tiempo y dinero",
      body: "Cuéntanos qué tareas repetitivas te quitan tiempo y descubre en 3 minutos cuánto te cuestan y cómo reducir ese gasto.",
      cta: "Calcular mi ahorro",
    },
  },
  craft: {
    view: "Ver creación",
    visitLive: "Visitar sitio ↗",
    viewSource: "Ver código ↗",
    started: "Inicio",
    tags: "Etiquetas",
    onThisPage: "En esta página",
    next: "Siguiente creación",
  },
  craftsmanTitle: "El Artesano",
  notFound: {
    title: "Página no encontrada",
    description: "Esta página no existe.",
    heading: "Nada en este yunque",
    imageAlt:
      "Un goblin desconcertado en pixel art sostiene un mapa junto a un letrero de madera que dice 404",
    back: "Volver a las creaciones",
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
  lightTheme: "Light theme",
  nav: { crafts: "Crafts", craftsman: "Craftsman" },
  craftCount: (count: number) => `${count} ${count === 1 ? "craft" : "crafts"}`,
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
    savings: {
      eyebrow: "Free self-check, in Spanish",
      title: "How much could you save?",
      body: "A three-minute form for small businesses in Chile: describe your repetitive tasks and see what they cost and how much you could save. The form is in Spanish.",
      cta: "Open the form",
    },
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
