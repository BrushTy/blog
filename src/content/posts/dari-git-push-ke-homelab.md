---
title: "Dari git push sampai live dalam homelab: CI, Kontainer dan ArgoCD"
date: 2026-11-23
tags: [homelab, ci, gitops, argocd, kontainer]
draft: true
---

<!--
  DRAF. Bahagian dalam [KURUNGAN] untuk kau isi sendiri dengan cerita kau.
  Bila dah siap, tukar `draft: true` jadi `draft: false` dan push.
-->

Blog yang kau tengah baca ni bukan duduk kat Vercel atau Netlify. Dia jalan dalam
**homelab** kitorang sendiri. Setiap kali aku `git push`, versi baru naik sendiri dalam
lebih kurang **3 minit**, tanpa aku sentuh server langsung.

Ni cerita macam mana aku sambung semua tu, dan apa yang aku faham lepas buat.

## Tugasan dari Ariff

[TULIS SINI: macam mana Ariff bagi task ni, apa perasaan kau masa mula-mula baca.]

Task dia ringkas je atas kertas:

1. Homelab kita ada container registry sendiri, **Kontainer** (dijaga oleh Zack).
2. Buat repo sendiri untuk blog.
3. Guna GitHub Actions untuk build image dan push ke Kontainer, guna API token.
4. Dalam k8s homelab, buat ArgoCD app baru yang sync dengan Kontainer.

## Gambaran besar: kedai roti

Cara paling senang aku faham flow ni: bayangkan sebuah **kedai roti**.

| Kedai roti | Dalam homelab |
|---|---|
| Aku tulis **resepi** baru | `git push` ke repo blog |
| **Tukang masak** bakar roti ikut resepi | **GitHub Actions** build image ikut `Dockerfile` |
| Roti masuk **stor**, berlabel tarikh | Image masuk **Kontainer** dengan tag `20261123-150501-27fccbc` |
| **Pengurus stor** check tiap 2 minit: ada roti baru? | **Argo CD Image Updater** check tag baru dalam Kontainer |
| Dia tulis arahan baru dalam **buku log** | Dia commit tag baru dalam repo `homelab-faz` |
| **Penjaga kaunter** baca buku log, letak roti baru kat rak | **ArgoCD** nampak commit tu, tukar pod lama dengan pod baru |

```
git push ─▶ GitHub Actions ─▶ Kontainer ─▶ Image Updater ─▶ git (homelab-faz) ─▶ ArgoCD ─▶ pod baru
```

Benda penting yang aku baru faham: **git ialah buku log**. Takde siapa ubah cluster
dengan tangan. Kalau nak tahu versi mana tengah jalan, tengok je git.

## Langkah 1: Blog dan Dockerfile

Blog ni guna **Astro**. Aku tulis post dalam Markdown, dan Astro tukar jadi HTML biasa.

`Dockerfile` dia ada dua peringkat:

1. **Node** build site jadi folder `dist/` (HTML, CSS).
2. **nginx** hidangkan folder tu. Node tak ikut masuk image akhir, jadi image cuma ~25 MB.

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

Kenapa `nginx-unprivileged`? Sebab dia jalan sebagai user biasa, bukan root. Kalau ada
orang pecah masuk pun, kuasa dia terhad.

## Langkah 2: GitHub Actions push ke Kontainer

Setiap push ke `main`, workflow ni:

1. Kira **tag**: masa commit (UTC) + 7 huruf pertama SHA, contoh `20261123-150501-27fccbc`.
2. Login ke Kontainer guna **API token**.
3. Build image dan push.

Kenapa tag macam tu? Sebab bila disusun ikut abjad, yang **paling baru sentiasa duduk
paling bawah**. Senang untuk Image Updater pilih.

### Token: kunci stor

Aku buat API token dalam UI Kontainer (login guna authentik), lepas tu simpan dalam
GitHub sebagai **Actions secrets**:

- `KONTAINER_USERNAME`
- `KONTAINER_TOKEN`

Token tak boleh masuk dalam kod. Kalau masuk, semua orang yang tengok repo boleh guna
kunci tu. Dalam secret, robot CI boleh guna, tapi takde siapa boleh baca balik.

### Silap aku: O dengan 0 😅

Run pertama hijau, tapi image tak sampai Kontainer. Rupanya langkah login kena
**skip**. Bila tengok balik, nama secret aku tulis **`K0NTAINER_T0KEN`**, guna nombor
kosong, bukan huruf O.

Bagi komputer, dua nama tu benda lain langsung. Buang, buat semula, terus jadi.

Pengajaran: **hijau tak semestinya betul**. Baca setiap langkah dalam log.

[TULIS SINI: apa kau rasa masa jumpa silap ni.]

## Langkah 3: Kontainer jadi public

Lepas image masuk, repo dalam Kontainer masih **private**. Homelab tak boleh tarik
image tu sebab takde kunci.

Aku tukar jadi **public**. Ni selamat sebab:

- **Baca** (pull): sesiapa boleh. Blog memang untuk orang baca.
- **Tulis** (push): masih perlukan token. Orang lain tak boleh tukar image aku.

## Langkah 4: ArgoCD app dan Image Updater

Dalam repo `homelab-faz`, ditambah:

- **Deployment + Service**: pod nginx yang jalankan blog, dengan health check `/healthz`.
- **HTTPRoute**: bagi blog ada alamat dalam tailnet.
- **ArgoCD Application** `brushty-blog`: suruh ArgoCD jaga folder tu.
- **ImageUpdater** `brushty-blog`: suruh Image Updater pantau `brushty/blog` dalam Kontainer.

Tag yang tengah jalan disimpan dalam `kustomization.yaml`:

```yaml
images:
  - name: kontainer.nazhan.fans/brushty/blog
    newTag: 20261123-150501-27fccbc
```

Baris `newTag` tu yang Image Updater tukar sendiri setiap kali ada versi baru.

## Ujian sebenar

Aku tambah satu ayat dalam post pertama dan push:

- **23:05:03**: push
- **23:08:20**: ayat tu dah muncul kat web

Lebih kurang **3 minit**, dan aku tak sentuh apa-apa di tengah jalan. Dalam git
`homelab-faz` pun ada commit baru dari `argocd-image-updater`:

```
chore(brushty-blog): update image to a newer tag
```

## Apa aku belajar

- **CI** (GitHub Actions): robot yang build image setiap kali push.
- **Registry** (Kontainer): stor untuk simpan image, dengan label versi.
- **GitOps** (ArgoCD): git ialah sumber kebenaran; cluster ikut apa yang ada dalam git.
- **Image Updater**: jambatan antara registry dengan git.
- **Secret**: kunci tak pernah masuk kod.
- [TAMBAH SINI: apa-apa lagi yang kau rasa paling "aha!".]

## Lepas ni

[TULIS SINI: apa kau nak cuba lepas ni. Contoh: buka blog ni kepada orang awam guna
Cloudflare Tunnel, tambah RSS, atau tulis post pasal SSO.]

Terima kasih Ariff sebab tolak aku keluar dari zon selesa, dan Zack untuk Kontainer.
