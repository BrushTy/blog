import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// Every Markdown file in src/content/posts/ is a post. A post with `draft: true` is not built.
const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
