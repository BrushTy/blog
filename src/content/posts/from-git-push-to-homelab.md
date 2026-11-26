---
title: "From git push to live on the homelab: CI, Kontainer and ArgoCD"
date: 2026-11-23
tags: [homelab, ci, gitops, argocd, kontainer]
description: "How a git push becomes a live page in about 3 minutes, with GitHub Actions, Kontainer and ArgoCD."
cover: "/covers/pipeline.svg"
draft: true
---

<!--
  DRAFT. Fill in the [BRACKETS] with your own story.
  When it is ready, change `draft: true` to `draft: false` and push.
-->

The blog you are reading is not hosted on Vercel or Netlify. It runs on our own
**homelab**. Every time I `git push`, the new version goes live by itself in about
**3 minutes**, without me touching a server.

In this post I share how everything is connected, and what I understood after building it.

## The task from Ariff

[WRITE HERE: how Ariff gave you this task, and how you felt when you first read it.]

On paper, the task was short:

1. Our homelab has its own container registry, **Kontainer** (maintained by Zack).
2. Create your own repo for your blog.
3. Use GitHub Actions to build the image and push it to Kontainer, using an API token.
4. On the homelab's Kubernetes cluster, create a new ArgoCD app that syncs with Kontainer.

## The big picture: a bakery

The easiest way for me to understand this flow is to picture a **bakery**.

| In the bakery | In the homelab |
|---|---|
| I write a new **recipe** | `git push` to the blog repo |
| The **baker** bakes bread from the recipe | **GitHub Actions** builds an image from the `Dockerfile` |
| The bread goes to the **storeroom**, labelled with a date | The image is stored in **Kontainer** with a tag like `20261123-150501-27fccbc` |
| The **store manager** checks every 2 minutes: any new bread? | **Argo CD Image Updater** checks Kontainer for a new tag |
| They write the new order in the **logbook** | It commits the new tag to the `homelab-faz` repo |
| The **counter staff** read the logbook and put the new bread on the shelf | **ArgoCD** sees the commit and replaces the old pod with a new one |

```
git push ─▶ GitHub Actions ─▶ Kontainer ─▶ Image Updater ─▶ git (homelab-faz) ─▶ ArgoCD ─▶ new pod
```

One important thing I learned: **git is the logbook**. Nobody changes the cluster by hand.
If you want to know which version is running, just look at git.

## Step 1: The blog and its Dockerfile

This blog uses **Astro**. I write posts in Markdown, and Astro turns them into plain HTML.

The `Dockerfile` has two stages:

1. **Node** builds the site into a `dist/` folder (HTML and CSS).
2. **nginx** serves that folder. Node is left out of the final image, so the image is only
   about 25 MB.

```dockerfile
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
```

Why `nginx-unprivileged`? It runs as a normal user, not root. If someone ever breaks in,
what they can do is limited.

## Step 2: GitHub Actions pushes the image to Kontainer

On every push to `main`, the workflow:

1. Works out the **tag**: the commit time (UTC) plus the first 7 characters of the SHA,
   for example `20261123-150501-27fccbc`.
2. Logs in to Kontainer with an **API token**.
3. Builds the image and pushes it.

Why that tag format? When the tags are sorted alphabetically, **the newest one is always
last**. That makes it easy for Image Updater to pick the latest version.

### The token: the key to the storeroom

I created an API token in the Kontainer web UI (logging in through authentik), then saved
it in GitHub as **Actions secrets**:

- `KONTAINER_USERNAME`
- `KONTAINER_TOKEN`

A token must never go into the code. If it did, anyone who can see the repo could use that
key. As a secret, the CI robot can use it, but nobody can read it back.

### My mistake: the letter O and the number 0

The first run was green, but the image never reached Kontainer. It turned out the login
step had been **skipped**. When I looked again, I had named the secret
**`K0NTAINER_T0KEN`**, with zeros instead of the letter O.

To a computer, those are two completely different names. After deleting the secrets and
creating them again, everything worked.

The lesson: **green does not always mean right**. Read every step in the log.

[WRITE HERE: how you felt when you found this mistake.]

## Step 3: Making the Kontainer repo public

After the first image was pushed, the repo in Kontainer was still **private**. The homelab
could not pull the image, because it had no key.

I changed it to **public**. This is safe because:

- **Reading** (pull): anyone can. A blog is meant to be read anyway.
- **Writing** (push): still needs the token. Nobody else can change my image.

## Step 4: The ArgoCD app and Image Updater

A few things were added to the `homelab-faz` repo:

- **Deployment and Service**: the nginx pod that runs the blog, with a `/healthz` health check.
- **HTTPRoute**: gives the blog an address on the tailnet.
- **ArgoCD Application** `brushty-blog`: tells ArgoCD to look after that folder.
- **ImageUpdater** `brushty-blog`: tells Image Updater to watch `brushty/blog` in Kontainer.

The tag that is running is kept in `kustomization.yaml`:

```yaml
images:
  - name: kontainer.nazhan.fans/brushty/blog
    newTag: 20261123-150501-27fccbc
```

That `newTag` line is what Image Updater changes by itself each time there is a new version.

## The real test

I added one sentence to my first post and pushed:

- **23:05:03**: push
- **23:08:20**: the sentence was live on the site

About **3 minutes**, and I did not touch anything along the way. In the `homelab-faz` git
history there was also a new commit from `argocd-image-updater`:

```
chore(brushty-blog): update image to a newer tag
```

## What I learned

- **CI** (GitHub Actions): a robot that builds the image on every push.
- **Registry** (Kontainer): a storeroom for images, labelled by version.
- **GitOps** (ArgoCD): git is the source of truth; the cluster follows what is in git.
- **Image Updater**: the bridge between the registry and git.
- **Secrets**: keys never go into the code.
- [ADD HERE: anything else that gave you an "aha!" moment.]

## What's next

[WRITE HERE: what you want to try next. For example, opening this blog to the public
through a Cloudflare Tunnel, adding RSS, or writing a post about SSO.]

Thank you to Ariff for pushing me out of my comfort zone, and to Zack for Kontainer.
