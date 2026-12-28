---
title: "Portamo kali den pasang SSO guno GitHub dongan authentik"
description: "SSO, OAuth dongan OIDC dalam bahaso yang sonang, dan camno den hidupkan balek satu login GitHub untuk ArgoCD kek homelab."
---

## Ngapo den tulih ni

Den baghu dalam duniyo homelab. Kawan den, Ariff, ado satu kek ghumah dio, dan dio bagi den tugeh
kocik-kocik supayo den bolaja sambil buek.

Tugeh den bunyi eh sonang: **pasang balek single sign-on kek homelab.** Rupo-rupo eh banyak bondo
den kono faham dulu. Post ni catatan apo yang den bolaja, dari oghang yang boborapo minggu lopeh
tak tau langsung apo tu OAuth.

## Masalah asal: satu password kongsi ghamai-ghamai

Homelab tu jalan ateh satu PC: Proxmox, tigo VM, dan satu cluster Kubernetes kocik (k3s) kek
ateh dio. App dipasang olih **ArgoCD**, yang baco repo git dan samokan cluster dongan apo yang
ado dalam tu.

ArgoCD ado satu akaun `admin` yo yang somuo oghang kongsi. Kalau password tu bocor, somuo kono,
dan log pun tak dapek tunjuk siapo buek apo.

Dulu homelab ni ado SSO. Lopeh tu repo dio dikomeh, dan authentik (sorvis login tu) kono buang
sokali. Jadi kojo den, bawak balek dio, untuk ArgoCD dulu.

## Tigo pokataan yang buek den poning

### SSO: idea dio

**Single Sign-On** maksud eh ekau login sokali, lopeh tu dapek masuk banyak app.

Macam bangunan opis: ekau tunjuk pas sokali kek pintu dopan, lopeh tu buleh masuk bilik lain.
SSO tu *matlamat*, bukan teknologi.

### OAuth 2.0: kobonaran

OAuth ialah caro nak bagi app **kobonaran yang tohad**, tak payah bagi password ekau.

Macam kad kunci hotel: dio bukak bilik ekau yo, untuk tompoh yang ditotapkan. Kunci induk ekau
tak dapek.

Yang buek den tokojut: **OAuth tak cakap siapo ekau.** Dio bagi kobonaran yo.

### OIDC: identiti

**OpenID Connect** tu OAuth campua "kad pongonalan". Solain kobonaran, dio bagi **ID token** yang
ado namo ekau, email ekau, dongan kumpulan mano ekau masuk.

Kalau OAuth tu kad kunci hotel, OIDC tu kad kunci **dongan** kad pongonalan sokali.

## Pilih tool: authentik, oauth2-proxy ko Dex?

"Login guno GitHub" ni buleh dibuek dongan banyak caro. Ariff suruh den pilih sondighi, sobab
tugeh ni untuk bolaja. Tigo ni yang den tongok:

| Tool | Macam | Sosuai untuk |
|---|---|---|
| **oauth2-proxy** dongan GitHub | jago yang bodighi dopan satu pintu | satu app yang **tak ado** login sondighi |
| **Dex** (dah sodio dalam ArgoCD) | kaunter kocik dalam satu bilik | ArgoCD yo |
| **authentik** dongan GitHub | kaunter kosolamatan kek lobi | **banyak** app kongsi satu login |

oauth2-proxy tu yang ghingan dan copek, dan Ariff guno dio kalau GitHub yo yang dio nak. Tapi
ArgoCD momang dah faham OIDC, dan jago kek dopan pintu tak bagitau ArgoCD siapo den. authentik
lobih boghek (satu server, satu worker dongan satu database), tapi lobih komeh kalau nanti ado
app lain yang nak login samo. Den pilih authentik.

## Ngapo authentik duduk kek tongah?

Soalan portamo den: ngapo tak sambung yo ArgoCD torus ko GitHub?

Jawapan dio: **GitHub cakap OAuth yo, bukan OIDC.** Tapi ArgoCD nak OIDC. Jadi **authentik** duduk
kek tongah sobagai ponterjomah:

```
GitHub (OAuth)  ->  authentik  ->  ArgoCD (OIDC)
```

authentik ni dipanggil **Identity Provider (IdP)**. Dio somak siapo ekau, lopeh tu bagi "pas" yang
somuo app faham.

Untung dio laie: authentik buleh tanyo GitHub, "oghang ni ado dalam team admin tak?" Kalau tak ado,
balek la dio. Jadi nak bagi ko tarik akses oghang, tuka yo team kek GitHub.

## Laluan login, satu-satu

```
1. Den klik "Log in via authentik" kek ArgoCD
2. ArgoCD hanta den ko authentik
3. authentik hanta den ko GitHub
4. Den login GitHub
5. GitHub hanta den balek ko authentik (ko "callback URL")
6. authentik somak: den ado dalam team admin? Ado.
7. authentik hanta den balek ko ArgoCD dongan ID token
8. ArgoCD baco token tu: "group argocd-admins", jadi den dapek admin
```

## Apo yang den buek, ikuik susunan

1. **Somak cluster dulu, tak ubah apo-apo.** Dari web Proxmox, den bukak shell kek VM portamo dan
   jalankan `kubectl` yang baco yo: tigo-tigo node Ready ko, authentik dah ado ko (tak ado), dan
   node mano yang buleh jalankan app platform.
2. **Tulih app tu dalam repo git.** Helm chart authentik, database dio, namo public untuk dio, dan
   satu skrip yang sotting dio melalui API. Tak ado yang dipasang dongan tangan: ArgoCD pasang apo
   yang ado dalam git.
3. **Masukkan secret ko dalam cluster.** Password database dongan kunci tandatangan authentik tak
   buleh ado dalam git. Den tampal melalui shell Proxmox, sobab den tak ado kek ghumah (nanti den
   ceghito kek bawah).
4. **Push ko `main`.** Boborapo minit lopeh tu ArgoCD dah siap pasang authentik, rekod DNS muncul
   sondighi, dan namo public tu monjawab.
5. **Komaskini OAuth app kek GitHub.** Callback URL dio maseh tunjuk ko domain lamo.
6. **Jalankan skrip sotting.** Dio buek provider ArgoCD, group `argocd-admins`, butang login
   GitHub, dongan syarat "team admin yo".
7. **Bagitau ArgoCD pasal authentik.** Yang ni ado kisah sikik, sobab ArgoCD tu bukan kitorang
   punyo untuk disotting (tongok kek bawah).
8. **Login.** "Log in via authentik", lopeh tu GitHub, dan den dah masuk ArgoCD guno namo sondighi,
   dongan somuo app Synced dan Healthy. Lopeh duo haghi asyik jumpo pokataan baghu, satu klik tu
   sodap botul ghaso eh.

## Bondo yang tak jadi (dan apo yang den bolaja)

### "Tak kek ghumah" maksud eh "tak sampai ko VM"

Tool untuk sotting (Ansible) bocakap dongan VM melalui rangkaian ghumah. Den tak ado kek ghumah,
jadi tiok arahan timeout yo. VM tu tak ado dalam tailnet, tapi host Proxmox ado. Jadi den guno
shell kek **web Proxmox** sobagai pintu bolakang: shell Proxmox, lopeh tu SSH ko VM.

Pongajaran: **console** VM dalam Proxmox tu macam skrin TV, tak buleh paste. **Shell node Proxmox**
buleh paste. Lamo jugo maso den habih kek situ.

Den pun lobih dari sokali jalankan arahan kek tompek yang salah. `history -c` masuk ko terminal Mac
den, bukan Proxmox (zsh tak konal pun pilihan tu), dan `sudo k3s kubectl` kek Mac den cumo mintak
password Mac. Sekarang den tongok prompt dulu sobolum taip: `root@pve` tu Proxmox, `vm1@vm1` tu VM,
dan namo den sondighi tu laptop den.

### DNS ingek jawapan "tak ado"

Lopeh authentik live, somuo oghang buleh bukak kocuali den. DNS Wi-Fi den dah tanyo namo tu boborapo
minit **sobolum** dio wujud, dapek jawapan "tak ado namo tu", dan dio ingek jawapan tu 30 minit.
Den kosongkan cache Mac pun tak jalan, sobab jawapan lamo tu ado jugo kek server DNS Wi-Fi.

Pongajaran: jangan cari namo yang bolum ekau buek. Kalau dah tocari, tunggu yo la.

### Callback URL, laie sokali

GitHub cumo hanta ekau balek ko alamat yang dah **didaftarkan**. OAuth app tu maseh ado domain lamo
sobagai callback, jadi login tu akan gagal dongan:

> The `redirect_uri` is not associated with this application.

> Macam pindah ghumah tapi tak tuka alamat: surek maseh sampai ko ghumah lamo.

Baiki dio satu kotak yo dalam sotting OAuth app. (GitHub sekarang bagi boborapo redirect URI untuk
satu app, jadi nak pindah pun sonang.)

### ArgoCD tu oghang lain punyo

Den ingekkan buleh ubah sotting ArgoCD dalam repo kitorang. Tapi ArgoCD tu sondighi dipasang olih
**Flux**, dari repo lain yang den tak ado akses. Apo yang den ubah dongan tangan kek situ, Flux
buleh tulih balek.

Nasib baik: Flux tu tak disotting untuk tongok porubahan kocik (tak ado drift detection), dan tak
ado tompek lain dio baco sotting. Jadi den tambah kunci login yo ko sotting ArgoCD dari repo kitorang
sondighi, dan biar ArgoCD pasang sondighi. Kalau satu haghi upgrade Flux buang bondo tu, ArgoCD
lotak balek.

Pongajaran: sobolum ubah apo-apo, cari tau dulu **siapo tuan dio**.

### Password masuk dalam chat

Untuk login sobagai admin authentik, den koluakan password dio kek terminal. Tapi den taip arahan
tu kek tompek yang output dio masuk jugo ko chat den dongan AI yang tolong den, jadi password tu
masuk dalam porbualan. Den bagitau Ariff, dan dio kato tak apo biakan yo kali ni. Homelab dio, jadi
dio la yang putuihkan.

Pongajaran: baco secret kek tompek yang ekau sorang yo buleh nampak.

## Istilah yang den dah faham

| Istilah | Pendek kato |
|---|---|
| Client ID | namo app (public) |
| Client secret | password app (rahsio) |
| Callback / redirect URI | alamat balek lopeh login |
| Scope | kobonaran yang dimintak, contoh `read:org` |
| Access token | kad kunci (OAuth) |
| ID token | kad pongonalan (OIDC) |
| Issuer | siapo yang koluakan token; app somak token dongan dio |
| IdP | kaunter yang somak identiti (authentik) |
| GitOps | cluster ikuik apo yang ado dalam git (ArgoCD) |

## Apo yang den bolaja

- **OAuth tu bukan login.** Dio bagi kobonaran yo. OIDC yang bagitau app siapo ekau, dan sobab tu
  authentik kono duduk kek tongah GitHub dongan ArgoCD.
- **Somak dulu sobolum ubah.** Tiok `kubectl get` yang den jalankan mulo-mulo tu bagitau den bondo
  yang kalau tak, dah tontu den rosakkan: node mano yang pod buleh jalan, authentik momang botul
  dah tak ado, dan apo yang dah ado dalam sotting ArgoCD.
- **Tak apo tanyo "cubo torang sonang-sonang" banyak kali.** Den tanyo apo maksud SSO, OAuth, OIDC,
  issuer dongan callback, satu-satu, sampai somuo masuk.
- **Lopeh ni:** buek `kubectl` dongan Freelens jalan dari luar ghumah, dan mungkin lotak proxy
  authentik kek dopan JupyterLab bilo dio ado balek.

Timo kasih kek Ariff untuk homelab ni dan sobab bagi den pilih caro sondighi. Kalau ekau pun baghu
nak bolaja: rosakkan bondo kek homelab, bukan kek tompek kojo, dan tulih apo yang ekau bolaja.
