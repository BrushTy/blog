# blog

BrushTy's blog: notes from learning the homelab. Astro builds static pages; nginx serves them.

```
git push -> GitHub Actions builds the image -> Kontainer (kontainer.nazhan.fans/brushty/blog)
         -> Argo CD Image Updater writes the new tag to homelab-faz -> ArgoCD deploys it
```

- A post is a Markdown file in `src/content/posts/`. `draft: true` keeps it off the site.
- Run it locally: `docker build -t blog . && docker run --rm -p 8080:8080 blog`, then open
  http://localhost:8080.
- The workflow needs two Actions secrets, `KONTAINER_USERNAME` and `KONTAINER_TOKEN`; see
  `.github/workflows/image.yml`.
