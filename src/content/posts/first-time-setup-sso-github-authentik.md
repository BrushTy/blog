---
title: "First time aku setup SSO dengan GitHub + authentik"
date: 2026-11-23
tags: [homelab, sso, oauth, oidc, authentik]
draft: true
---

<!--
DRAF. Tulis semula dengan ayat sendiri. Bahagian [DALAM KURUNGAN] untuk awak isi.
Jangan masukkan: client secret, password, token, IP dalaman, atau screenshot yang ada benda tu.
-->

## Kenapa aku tulis ni

[Satu dua ayat: siapa awak, dan macam mana awak mula dengan homelab ni. Contoh:
"Aku baru belajar pasal homelab. Kawan aku, Ariff, bagi aku tugasan pertama..."]

Tugasan aku senang je bunyinya: **guna satu login untuk semua app dalam homelab.** Rupanya
banyak benda aku kena faham dulu. Post ni catatan apa yang aku belajar, dari kaca mata orang
yang langsung tak tahu apa itu OAuth seminggu lepas.

## Masalah asal: terlalu banyak password

Homelab ni ada beberapa app web:

- **ArgoCD**: deploy app dalam Kubernetes
- **Kontainer**: container registry yang ada UI
- **OpenBao**: tempat simpan secret

Setiap satu ada login sendiri. ArgoCD pula guna satu akaun `admin` yang semua orang kongsi.
Kalau password tu bocor, semua orang terjejas, dan dalam log kita tak tahu siapa yang buat apa.

## Tiga perkataan yang aku keliru

### SSO: idea dia

**Single Sign-On** = login sekali, masuk banyak app.

Macam bangunan pejabat: tunjuk kad di pintu utama sekali, lepas tu boleh masuk bilik-bilik lain.
SSO ialah *matlamat*, bukan teknologi.

### OAuth 2.0: kebenaran

OAuth ialah cara bagi satu app **kebenaran terhad** tanpa bagi password kita.

Macam kad kunci hotel: ia buka bilik kita je, untuk tempoh tertentu. Kita tak dapat kunci induk.

Yang aku tak sangka: **OAuth tak beritahu siapa kita.** Dia cuma bagi kebenaran.

### OIDC: identiti

**OpenID Connect** = OAuth + "kad pengenalan". Selain kebenaran, dia bagi satu **ID token** yang
tulis nama kita, email, dan group mana kita masuk.

Kalau OAuth tu kad kunci hotel, OIDC ialah kad kunci **dan** IC sekali.

## Kenapa ada authentik di tengah?

Ini soalan pertama aku: kenapa tak sambung ArgoCD terus ke GitHub?

Jawapannya: **GitHub hanya cakap OAuth, bukan OIDC.** Tapi ArgoCD, Kontainer dan OpenBao
semua nak OIDC. Jadi kita letak **authentik** di tengah sebagai penterjemah:

```
GitHub (OAuth)  ->  authentik  ->  ArgoCD / Kontainer / OpenBao (OIDC)
```

authentik ni dipanggil **Identity Provider (IdP)**. Dia macam pengawal di pintu masuk: dia
sahkan siapa kita, kemudian bagi "kad" yang semua app faham.

Bonus: authentik boleh tanya GitHub, "orang ni ahli team admin tak?" Kalau bukan, dia tolak.
Jadi nak bagi atau tarik akses seseorang, cuma ubah team dalam GitHub.

## Flow login, langkah demi langkah

```
1. Aku klik "Login" di ArgoCD
2. ArgoCD hantar aku ke authentik
3. authentik hantar aku ke GitHub
4. Aku login GitHub
5. GitHub hantar aku balik ke authentik (ke "callback URL")
6. authentik semak: aku ahli team admin? Ya.
7. authentik hantar aku balik ke ArgoCD dengan ID token
8. ArgoCD baca token: "group argocd-admins", jadi aku dapat admin
```

## Apa yang aku buat sendiri

[Ceritakan dengan ayat sendiri. Contoh poin:]

1. **Buat OAuth app dalam GitHub.** [Apa yang awak isi: nama app, homepage URL, callback URL.]
2. **Simpan client ID dan client secret.** Client ID tu macam nama app (tak rahsia). Client
   secret tu macam password app, jadi ia tak boleh masuk git atau ditampal dalam chat.
   [Cerita sikit pasal tersalah paste client ID dalam fail secret, kalau nak.]
3. **Uji login.** [Apa perasaan bila nampak nama sendiri muncul di ArgoCD.]

## Bila semuanya rosak: callback URL

Bahagian paling banyak aku belajar.

Beberapa hari lepas setup, homelab pindah ke domain baru. Tiba-tiba login GitHub keluar ralat:

> The `redirect_uri` is not associated with this application.

Rupanya **callback URL** tu ialah "alamat pulang" lepas login. GitHub hanya hantar balik ke alamat
yang dah didaftarkan. Domain berubah, alamat pulang lama dah tak wujud, jadi GitHub tolak.

Penyelesaiannya: tukar callback URL dalam setting OAuth app GitHub ke domain baru.

> Macam pindah rumah tapi tak update alamat: surat sampai ke rumah lama.

## Istilah yang aku dah faham sekarang

| Istilah | Maksud ringkas |
|---|---|
| Client ID | nama app (awam) |
| Client secret | password app (rahsia) |
| Callback / redirect URI | alamat pulang lepas login |
| Scope | kebenaran yang diminta, contoh `read:org` |
| Access token | kad kunci (OAuth) |
| ID token | kad pengenalan (OIDC) |
| Issuer | siapa yang keluarkan token |
| IdP | pengawal yang sahkan identiti (authentik) |

## Apa yang aku belajar

- [Satu benda teknikal yang paling "aha" untuk awak]
- [Satu benda tentang cara belajar: contoh, tak apa tanya "eli5" banyak kali]
- [Apa yang awak nak explore lepas ni]

[Penutup: terima kasih kepada Ariff, dan ajak pembaca yang baru mula untuk cuba juga.]
