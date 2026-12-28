---
title: "Dari git push sampai live kek homelab, dan haghi registry den ghaib"
description: "Camno satu git push jadi laman yang live guno GitHub Actions, GHCR dongan ArgoCD, dan camno den pindahkan blog bilo registry image dio dah tak ado."
---

Blog yang ekau tongah baco ni tak duduk kek Vercel ko Netlify. Dio duduk kek **homelab**: PC
kawan den, Ariff, kek ghumah dio, dongan cluster Kubernetes kocik kek dalam.

Den mulo-mulo buek laluan dari `git push` sampai laman live ni bulan November. Bulan Disember,
den push post baghu, tapi build gagal, sobab tompek simpan image den dah tak ado laie. Post ni
ceghito duo-duo: camno laluan tu bojalan, dan camno den pindahkan dio.

## Tugeh dari Ariff

Tugeh dio pendek yo:

1. Homelab ado container registry sondighi, namo dio **Kontainer** (Zack yang jago).
2. Buek satu repo untuk blog sondighi.
3. Guno GitHub Actions untuk bino image dan push ko Kontainer.
4. Buek satu app ArgoCD kek cluster yang jalankan image tu.

## Gambaran bosa: kodai roti

Caro paling sonang untuk den faham ialah bayangkan **kodai roti**.

| Kek kodai roti | Kek homelab |
|---|---|
| Den tulih **resipi** baghu | `git push` ko repo blog |
| **Tukang roti** baka roti ikuik resipi | **GitHub Actions** bino image dari `Dockerfile` |
| Roti masuk **stor** | Image disimpan dalam **registry** |
| Ado oghang tulih posanan baghu dalam **buku log** | Versi baghu di-commit ko repo `homelab-faz` |
| **Budak kaunter** baco buku log dan tuka roti kek rak | **ArgoCD** nampak commit tu dan ganti pod lamo |

Buku log tu yang den tak sangko. Image baghu dalam registry tak ubah apo-apo pun. Cluster cumo
ikuik apo yang ditulih dalam git. Jadi kalau ekau nak tau versi mano yang tongah jalan, tongok
yo dalam git.

## Langkah 1: Blog dongan Dockerfile dio

Blog ni guno **Astro**. Den tulih post dalam Markdown, dan Astro tuka jadi HTML biaso.

`Dockerfile` dio ado duo poghingkat. **Node** bino laman ko dalam folder `dist/`, lopeh tu
**nginx** hidangkan folder tu. Node tak masuk dalam image akhir, jadi image tu kocik yo.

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

`nginx-unprivileged` jalan sobagai usor biaso, bukan root. Kalau ado oghang dapek poca masuk,
tak banyak yang dio buleh buek.

## Langkah 2: Versi portamo, guno Kontainer

Bulan November, laluan dio macam ni:

```
git push -> GitHub Actions -> Kontainer -> Image Updater -> homelab-faz -> ArgoCD -> pod baghu
```

**Argo CD Image Updater** yang tulih dalam buku log. Dio tongok kek Kontainer ado image baghu ko
tak, lopeh tu commit tag baghu ko `homelab-faz` untuk den. Den cubo tambah satu ayat dalam post
portamo den. Den push pukul 23:05:03, dan ayat tu live pukul 23:08:20. Den tak sontuh apo-apo
pun kek tongah-tongah tu.

### Silap den: huruf O dongan nombor 0

Sobolum tu jalan, ado satu run yang hijau, tapi tak ado image sampai ko Kontainer. Langkah login
dio **dilangkau**. Rupo-rupo eh den lotak namo secret `K0NTAINER_T0KEN`, guno nombor kosong,
bukan huruf O. Mano la workflow nak jumpo.

Lopeh den buek balek secret tu dongan namo yang botul, baghu jalan. Sojak tu den baco langkah
dalam log, walaupun run tu hijau.

## Langkah 3: Haghi registry tu ghaib

14 Disember, den push post SSO den, dan build gagal dongan ralat ni:

```
lookup kontainer.nazhan.fans: no such host
```

Kod den tak ado salah. Homelab tu dah dibino semulo dan dikomeh lobih kughang seminggu sobolum
tu, dan Kontainer antaro yang dibuang. Image Updater pun tak ado, app blog den dalam
`homelab-faz` pun samo.

Dalam bahaso kodai roti: tukang roti maseh kojo, tapi stor dio dah kono ghoboh.

## Langkah 4: Pindah ko GHCR

Den kono cari stor baghu. Den pilih **GHCR**, container registry GitHub sondighi, sobab kod
dongan build momang dah ado kek GitHub.

Kunci pun kughang. Kek Kontainer den kono buek API token dan simpan sobagai secret. Kek GHCR,
workflow login guno `GITHUB_TOKEN` yang GitHub bagi tiok kali run. Dio cumo polukan kobonaran
untuk tulih package:

```yaml
permissions:
  contents: read
  packages: write
```

Kali ni tak ado namo secret yang den buleh salah ejo.

### Package tu kono public

Lopeh build portamo, laman tu bagi ralat **502**. Package kek GHCR tu private, dan cluster tak
ado login untuk dio, jadi tak dapek la tarik image tu.

Den tuka package tu jadi public kek sotting dio. Cubaan portamo tak jadi, dan den tau pun sobab
den somak balek. Cubaan koduo baghu image tu buleh ditarik, dan laman tu naik.

Public kek sini maksud eh sesiapo buleh **muek turun** image tu. Nak push yang baghu tetap kono
ado kobonaran. Laie pun isi dio momang blog yang oghang ghamai buleh baco.

## Langkah 5: App ArgoCD

Ni bondo yang den tambah dalam `homelab-faz`:

- **Deployment dongan Service**: pod nginx, dongan somakan kosihatan `/healthz`.
- **Ingress**: suruh external-dns buek rekod DNS untuk `brushty.nzh.re`.
- **Rule Cloudflare Tunnel**: hanta oghang yang cari namo tu ko blog den.
- **ArgoCD Application**: suruh ArgoCD jago folder tu.

Versi portamo blog ni cumo buleh dibukak dalam rangkaian private kitorang. Yang ni public.

## Camno den deploy sekarang

Bilo tak ado Image Updater, den la yang tulih dalam buku log:

```
git push -> GitHub Actions -> GHCR
                                |
                     den salin digest image
                                v
                          homelab-faz -> ArgoCD -> pod baghu
```

Kek hujung tiok build, workflow tu tunjuk baris yang den nak. Den tampal ganti baris lamo dalam
`homelab-faz` dan push:

```yaml
image: ghcr.io/brushty/blog@sha256:7ea6c5687411f950c906cf9939c8705bc92c8fabc1b005363b3f7bc697de23bf
```

Yang panjang tu namo dio **digest**, cap jari image tu. Tag macam `latest` buleh tunjuk ko image
lain bosok. Digest sontiaso maksudkan image yang samo, jadi git cakap totap apo yang tongah jalan.
Nak balek ko versi lamo, den lotak balek yo baris lamo.

Lobih satu langkah dari dulu. Build dio sondighi dalam 40 saat yo.

## Apo yang den bolaja

- **CI** (GitHub Actions) bino image tiok kali push.
- **Registry** (Kontainer, lopeh tu GHCR) simpan image.
- **GitOps** (ArgoCD) buek cluster ikuik apo yang ado dalam git.
- **Tiok bahagian buleh diganti.** Den tuka registry, tapi post dongan `Dockerfile` den totap
  samo.
- **Somak hasil lopeh tuka sotting.** Run yang hijau dongan package private tu duo-duo nampak
  macam dah siap, padahal bolum.

## Lopeh ni

Den nak buek langkah digest tu automatik balek, supayo den cumo payah push blog yo.

Timo kasih kek Ariff untuk tugeh dongan homelab ni, dan kek Zack untuk Kontainer, ghumah portamo
blog ni.
