import { defineConfig } from "astro/config";

// Links in posts that leave this site open in a new tab. Links between our own pages do not.
// In .astro files, write target="_blank" on the link itself.
function externalLinksInNewTab() {
  const visit = (node) => {
    if (node.tagName === "a" && /^https?:\/\//.test(node.properties.href ?? "")) {
      node.properties.target = "_blank";
      node.properties.rel = ["noopener"];
    }
    node.children?.forEach(visit);
  };
  return visit;
}

// A static site: `astro build` writes plain HTML to dist/, which nginx serves (Dockerfile).
export default defineConfig({
  site: "https://bty.nzh.re",
  // Colours for both modes, as CSS variables; src/layouts/Base.astro picks between them.
  markdown: {
    rehypePlugins: [externalLinksInNewTab],
    shikiConfig: { themes: { light: "github-light-high-contrast", dark: "github-dark" }, defaultColor: false },
  },
});
