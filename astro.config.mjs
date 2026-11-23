import { defineConfig } from "astro/config";

// A static site: `astro build` writes plain HTML to dist/, which nginx serves (Dockerfile).
export default defineConfig({
  site: "https://brushty-blog.nazhan.fans",
});
