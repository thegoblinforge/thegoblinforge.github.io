import { rename, rmdir } from "node:fs/promises";
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";

// Cloudflare Pages serves the nearest `404.html` up the directory tree,
// but Astro only gives that file name to the root 404 page.
const localized404 = {
  name: "localized-404",
  hooks: {
    "astro:build:done": async ({ dir, pages }) => {
      for (const { pathname } of pages) {
        if (!/^[a-z]{2}\/404\/$/.test(pathname)) continue;
        const folder = new URL(pathname, dir);
        await rename(
          new URL("index.html", folder),
          new URL("../404.html", folder),
        );
        await rmdir(folder);
      }
    },
  },
};

export default defineConfig({
  site: "https://thegoblinforge.dev",
  base: "/",
  integrations: [mdx(), localized404],
  markdown: {
    shikiConfig: {
      themes: { dark: "vitesse-dark", light: "github-light-high-contrast" },
      defaultColor: "dark",
    },
  },
  vite: {
    plugins: [tailwindcss()],
    // `wrangler dev` in workers/diagnostico serves the API on 8787.
    server: { proxy: { "/api": "http://localhost:8787" } },
  },
});
