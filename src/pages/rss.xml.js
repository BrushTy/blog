import rss from "@astrojs/rss";
import { getCollection } from "astro:content";

// The feed at /rss.xml: a list of posts that RSS readers check for new ones. It reads the
// same Markdown files as the home page, so a new post appears here by itself. Never drafts.
export async function GET(context) {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  return rss({
    title: "BrushTy",
    description: "Homelab learning notes by Nabil Aiman, written by a beginner, for beginners.",
    site: context.site,
    items: posts
      .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
      .map((post) => ({
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.date,
        categories: post.data.tags,
        link: `/posts/${post.id}/`,
      })),
    customData: "<language>en</language>",
  });
}
