import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// Facts live once in a YAML file. Words live in one markdown file per language.
// The text schemas are strict so a fact cannot be set from a translation.

const craftsBase = "./src/content/crafts";
const craftsmanBase = "./src/content/craftsman";

const crafts = defineCollection({
  loader: glob({
    pattern: "*/craft.yaml",
    base: craftsBase,
    generateId: ({ entry }) => entry.split("/")[0]!,
  }),
  schema: z
    .object({
      title: z.string(),
      liveUrl: z.string().url().optional(),
      repoUrl: z.string().url().optional(),
      status: z.enum(["active", "wip", "archived"]),
      tags: z.array(z.string()).default([]),
      logo: z.string().optional(),
      startedAt: z.coerce.date(),
      featured: z.boolean().default(false),
      accent: z.enum(["primary", "secondary", "accent"]).default("primary"),
    })
    .strict(),
});

const craftPages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: craftsBase }),
  schema: z
    .object({
      summary: z.string().max(200),
      highlights: z
        .array(z.object({ value: z.string(), label: z.string() }))
        .max(4)
        .default([]),
    })
    .strict(),
});

const craftsman = defineCollection({
  loader: glob({ pattern: "profile.yaml", base: craftsmanBase }),
  schema: z
    .object({
      name: z.string(),
      avatarUrl: z.string().url(),
      links: z
        .array(
          z.object({
            label: z.string(),
            url: z.string().url(),
          }),
        )
        .default([]),
    })
    .strict(),
});

const craftsmanPages = defineCollection({
  loader: glob({ pattern: "*.{md,mdx}", base: craftsmanBase }),
  schema: z.object({ tagline: z.string() }).strict(),
});

export const collections = { crafts, craftPages, craftsman, craftsmanPages };
