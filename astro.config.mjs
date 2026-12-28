import { defineConfig } from "astro/config";

// A static site: `astro build` writes plain HTML to dist/, which nginx serves (Dockerfile).
export default defineConfig({
  site: "https://bty.nzh.re",
  // Colours for both modes, as CSS variables; src/layouts/Base.astro picks between them.
  markdown: {
    shikiConfig: { themes: { light: "github-light-high-contrast", dark: "github-dark" }, defaultColor: false },
  },
});
