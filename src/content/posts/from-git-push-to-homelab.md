---
title: "From git push to live on the homelab, and the day my registry disappeared"
date: 2026-12-21
tags: [homelab, ci, gitops, argocd, ghcr]
description: "How a git push becomes a live page with GitHub Actions, GHCR and ArgoCD, and how I moved my blog when its image registry was gone."
cover: "/covers/pipeline.svg"
draft: false
---

The blog you are reading is not hosted on Vercel or Netlify. It runs on a **homelab**: my
friend Ariff's PC at home, with a small Kubernetes cluster on it.

I first built the path from `git push` to a live page in November. In December I pushed a
new post and the build failed, because the place that stored my images no longer existed.
This post covers both: how the path works, and how I moved it.

## The task from Ariff

The task was short:

1. The homelab had its own container registry, **Kontainer** (maintained by Zack).
2. Create a repo for my own blog.
3. Use GitHub Actions to build an image and push it to Kontainer.
4. Create an ArgoCD app on the cluster that runs it.

## The big picture: a bakery

The easiest way for me to understand this is to picture a **bakery**.

| In the bakery | In the homelab |
|---|---|
| I write a new **recipe** | `git push` to the blog repo |
| The **baker** bakes bread from it | **GitHub Actions** builds an image from the `Dockerfile` |
| The bread goes to the **storeroom** | The image is stored in a **registry** |
| Someone writes the new order in the **logbook** | The new version is committed to the `homelab-faz` repo |
| The **counter staff** read the logbook and change the shelf | **ArgoCD** sees the commit and replaces the old pod |

The logbook is the part I did not expect. A new image in the registry changes nothing by
itself. The cluster only follows what is written in git, so if you want to know which
version is running, you look at git.

## Step 1: The blog and its Dockerfile

This blog uses **Astro**. I write posts in Markdown, and Astro turns them into plain HTML.

The `Dockerfile` has two stages. **Node** builds the site into a `dist/` folder, then
**nginx** serves that folder. Node is left out of the final image, which keeps it small.

```dockerfile
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
```

`nginx-unprivileged` runs as a normal user instead of root. If someone ever breaks in, what
they can do is limited.

## Step 2: The first version, with Kontainer

In November, the path looked like this:

```
git push -> GitHub Actions -> Kontainer -> Image Updater -> homelab-faz -> ArgoCD -> new pod
```

**Argo CD Image Updater** was the one writing in the logbook. It checked Kontainer for a new
image and committed the new tag to `homelab-faz` for me. I tested it by adding one sentence
to my first post. I pushed at 23:05:03, and the sentence was live at 23:08:20. I did not
touch anything in between.

### My mistake: the letter O and the number 0

Before that worked, I had a run that was green, but no image reached Kontainer. The login
step had been **skipped**. I had named the secret `K0NTAINER_T0KEN`, with zeros instead of
the letter O, so the workflow could not find it.

After I created the secrets again with the right names, it worked. Since then I read the
steps in the log, even when the run is green.

## Step 3: The day the registry was gone

On 14 December I pushed my SSO post, and the build failed with this:

```
lookup kontainer.nazhan.fans: no such host
```

My code was fine. The homelab had been rebuilt and cleaned up a week or so earlier, and
Kontainer was one of the things removed. Image Updater was gone too, and so was my blog's
app in `homelab-faz`.

In bakery words: the baker was still working, but the storeroom had been knocked down.

## Step 4: Moving to GHCR

I needed a new storeroom. I picked **GHCR**, GitHub's own container registry, because the
code and the build were already on GitHub.

It also meant fewer keys. With Kontainer I had to create an API token and save it as a
secret. With GHCR, the workflow logs in with the `GITHUB_TOKEN` that GitHub gives to every
run. It only needs permission to write packages:

```yaml
permissions:
  contents: read
  packages: write
```

There was no secret name for me to misspell this time.

### The package has to be public

After the first build, the site answered with a **502** error. The package on GHCR was
private, and the cluster has no login for it, so it could not pull the image.

I changed the package to public in its settings. My first try did not go through, and I only
found out by checking again. After the second try, the image could be pulled and the site
came up.

Public here means anyone can **download** the image. Pushing a new one still needs
permission. The pages inside are on a public blog anyway.

## Step 5: The ArgoCD app

These are the pieces I added to `homelab-faz`:

- **Deployment and Service**: the nginx pod, with a `/healthz` health check.
- **Ingress**: tells external-dns to create the DNS record for `brushty.nzh.re`
  (now also `bty.nzh.re`).
- **A Cloudflare Tunnel rule**: sends visitors for that name to the blog.
- **ArgoCD Application**: tells ArgoCD to look after that folder.

The first version of this blog was only reachable on our private network. This one is
public.

## How I deploy now

Without Image Updater, I am the one who writes in the logbook:

```
git push -> GitHub Actions -> GHCR
                                |
                  I copy the image digest
                                v
                          homelab-faz -> ArgoCD -> new pod
```

At the end of each build, the workflow prints the exact line I need. I paste it over the
old one in `homelab-faz` and push:

```yaml
image: ghcr.io/brushty/blog@sha256:7ea6c5687411f950c906cf9939c8705bc92c8fabc1b005363b3f7bc697de23bf
```

The long part is a **digest**, the image's fingerprint. A tag like `latest` can point to a
different image tomorrow. A digest always means the same image, so git says exactly what is
running. To go back to an older version, I put the old line back.

It is one more step than before. The build itself takes about 40 seconds.

## What I learned

- **CI** (GitHub Actions) builds the image on every push.
- **A registry** (Kontainer, then GHCR) stores the images.
- **GitOps** (ArgoCD) makes the cluster follow what is in git.
- **Each part can be replaced.** I changed the registry, and my posts and `Dockerfile`
  stayed the same.
- **Check the result after changing a setting.** The green run and the private package both
  looked done when they were not.

## What's next

I want to make the digest step automatic again, so that a push to the blog is all I need to
do.

Thank you to Ariff for the task and the homelab, and to Zack for Kontainer, where this blog
first lived.
