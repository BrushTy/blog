import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// Every Markdown file in src/content/posts/ is a post. A post with `draft: true` is not built.
// `cover` is a picture in public/, e.g. "/covers/hello.svg", shown on the post's card on the
// home page. Without one, the card shows a plain coloured block with the first tag.
const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    description: z.string().optional(),
    cover: z.string().optional(),
  }),
});

// The same posts in loghat Negeri Sembilan. A file here has the same name as its English post,
// which keeps the date, tags, cover and draft setting. A post without one stays in English.
const postsN9 = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts-n9" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
  }),
});

export const collections = { posts, postsN9 };
