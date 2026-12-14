---
title: "My first time setting up SSO with GitHub and authentik"
date: 2026-12-14
tags: [homelab, sso, oauth, oidc, authentik, argocd]
description: "SSO, OAuth and OIDC explained simply, and how I brought back one GitHub login for ArgoCD in the homelab."
cover: "/covers/sso.svg"
draft: false
---

## Why I am writing this

I am new to homelabs. My friend Ariff runs one at home, and he gives me small tasks on it so
I can learn by doing.

My task sounded simple: **put single sign-on back in the homelab.** It turned out there was
a lot I had to understand first. This post is a record of what I learned, from someone who
had no idea what OAuth was a few weeks ago.

## The original problem: one shared password

The homelab runs on one PC: Proxmox, three VMs, and a small Kubernetes cluster (k3s) on
them. Apps are deployed by **ArgoCD**, which reads a git repo and makes the cluster match it.

ArgoCD had a single `admin` account that everyone shared. If that password leaked,
everyone was affected, and the logs could not show who did what.

The homelab used to have SSO. Then the repo was cleaned up and authentik (the login
service) was removed with it. So my job was to bring it back, for ArgoCD first.

## Three words that confused me

### SSO: the idea

**Single Sign-On** means you log in once and get into many apps.

Like an office building: you show your pass at the main entrance once, and then you can
walk into the other rooms. SSO is the *goal*, not a technology.

### OAuth 2.0: permission

OAuth is a way to give an app **limited permission** without handing over your password.

Like a hotel key card: it only opens your room, for a set time. You never get the master key.

What surprised me: **OAuth does not say who you are.** It only gives permission.

### OIDC: identity

**OpenID Connect** is OAuth plus an "ID card". Besides permission, it gives you an
**ID token** that contains your name, your email and the groups you belong to.

If OAuth is the hotel key card, OIDC is the key card **and** your ID card together.

## Picking a tool: authentik, oauth2-proxy or Dex?

"Use GitHub to log in" can be done in more than one way. Ariff told me to pick, because the
task was for learning. These were the three I looked at:

| Tool | Like | Good for |
|---|---|---|
| **oauth2-proxy** with GitHub | a guard standing in front of one door | one app with **no** login of its own |
| **Dex** (built into ArgoCD) | a small desk inside one room | ArgoCD only, nothing else |
| **authentik** with a GitHub source | the security desk in the lobby | **many** apps sharing one login |

oauth2-proxy is the light, quick option, and Ariff uses it when GitHub is all he needs. But
ArgoCD already understands OIDC, and a guard in front of the door would not tell ArgoCD who
I am. authentik is heavier (a server, a worker and a database), but it is the tidy option
once more apps want the same login. I went with authentik.

## Why is authentik in the middle?

My first question was: why not connect ArgoCD straight to GitHub?

The answer: **GitHub only speaks OAuth, not OIDC.** But ArgoCD wants OIDC. So **authentik**
sits in the middle as a translator:

```
GitHub (OAuth)  ->  authentik  ->  ArgoCD (OIDC)
```

authentik is called an **Identity Provider (IdP)**. It checks who you are, then gives you a
"pass" that every app understands.

A bonus: authentik can ask GitHub, "is this person in the admin team?" If not, they are
turned away. So to give or remove someone's access, you just change the team in GitHub.

## The login flow, step by step

```
1. I click "Log in via authentik" in ArgoCD
2. ArgoCD sends me to authentik
3. authentik sends me to GitHub
4. I log in to GitHub
5. GitHub sends me back to authentik (to the "callback URL")
6. authentik checks: am I in the admin team? Yes.
7. authentik sends me back to ArgoCD with an ID token
8. ArgoCD reads the token: "group argocd-admins", so I get admin
```

## What I did, in order

1. **Checked the cluster first, without changing anything.** From the Proxmox web UI I opened
   a shell on the first VM and ran read-only `kubectl` commands: are the three nodes Ready,
   is authentik already there (it was not), and which nodes may run platform apps.
2. **Wrote the app into the git repo.** authentik's Helm chart, its database, a public
   hostname for it, and a script that sets it up through its API. Nothing is applied by
   hand: ArgoCD deploys whatever is in git.
3. **Put the secrets into the cluster.** The database password and authentik's signing key
   must never be in git. I pasted them in through the Proxmox shell, because I was not at
   home (more on this below).
4. **Pushed to `main`.** A few minutes later ArgoCD had built authentik, a DNS record
   appeared by itself, and the public name answered.
5. **Updated the GitHub OAuth app.** Its callback URL still pointed at an old domain.
6. **Ran the setup script.** It created the ArgoCD provider, the `argocd-admins` group, the
   GitHub login button, and the "admin team only" rule.
7. **Told ArgoCD about authentik.** This part had a twist, because ArgoCD is not ours to
   configure (see below).
8. **Logged in.** "Log in via authentik", then GitHub, and I was in ArgoCD as myself, with
   every app Synced and Healthy. After two days of new words, that one click felt good.

## Things that went wrong (and what they taught me)

### "Not at home" means "can't reach the VMs"

The setup tool (Ansible) talks to the VMs over the home network. I was not at home, so every
command just timed out. The VMs are not on the tailnet, but the Proxmox host is, so I used
the shell in the **Proxmox web UI** as a back door: Proxmox shell, then SSH into the VM.

Lesson: the VM's own **console** in Proxmox is like a TV screen, so you cannot paste into it.
The **Proxmox node's shell** can paste. That difference cost me a while.

I also ran commands in the wrong place more than once. `history -c` went into my Mac's
terminal instead of Proxmox (zsh does not even know that option), and `sudo k3s kubectl`
on my Mac just asked for my Mac's password. Now I check the prompt before I type:
`root@pve` is Proxmox, `vm1@vm1` is the VM, and my own name is my laptop.

### DNS remembers "no"

After authentik went live, it worked for everyone except me. My Wi-Fi's DNS server had
asked for the name a few minutes **before** it existed, got "no such name", and remembered
that answer for 30 minutes. Flushing my Mac's cache did not help, because the old answer
was cached on the Wi-Fi's DNS server too.

Lesson: don't look up a name before you create it. If you did, wait it out.

### The callback URL, again

GitHub only sends you back to a **registered** return address. The OAuth app still had the
old domain as its callback, so the login would have failed with:

> The `redirect_uri` is not associated with this application.

> Like moving house without updating your address: the mail still goes to the old house.

The fix was one field in the OAuth app's settings. (GitHub now allows several redirect
URIs per app, which makes moving easier.)

### ArgoCD belongs to someone else

I expected to edit ArgoCD's settings in our repo. But ArgoCD itself is installed by **Flux**,
from a different repo I cannot access. Anything I change there by hand, Flux could write
back.

What saved me: Flux was not set to watch for small changes (no drift detection), and it
had no other place to read settings from. So I added just the login keys to ArgoCD's
settings from our own repo, letting ArgoCD apply them itself. If a Flux upgrade ever drops
them, ArgoCD puts them back.

Lesson: before changing something, find out **who owns it**.

### A password in the chat

To log in as authentik's admin, I printed its password in a terminal. But I typed the
command in a place where the output also went into my chat with the AI helping me, so the
password ended up in the conversation. I told Ariff, and he said it was fine to leave it
as it is this time. It is his homelab, so it is his call.

Lesson: read secrets only where only you can see them.

## Terms I now understand

| Term | In short |
|---|---|
| Client ID | the app's name (public) |
| Client secret | the app's password (secret) |
| Callback / redirect URI | the return address after login |
| Scope | the permission being asked for, e.g. `read:org` |
| Access token | the key card (OAuth) |
| ID token | the ID card (OIDC) |
| Issuer | who issues the token; the app checks tokens against it |
| IdP | the desk that checks identity (authentik) |
| GitOps | the cluster follows what is in git (ArgoCD) |

## What I learned

- **OAuth is not login.** It only gives permission. OIDC is what tells an app who you are,
  and that is why authentik has to sit between GitHub and ArgoCD.
- **Check before you change.** Every read-only `kubectl get` I ran first told me something
  I would otherwise have broken: which nodes the pods may run on, that authentik was really
  gone, and what was already in ArgoCD's settings.
- **It is fine to ask "explain it simply" again and again.** I asked what SSO, OAuth, OIDC,
  issuer and callback mean, one at a time, until each one clicked.
- **Next:** getting `kubectl` and Freelens to work from outside home, and maybe putting
  authentik's proxy in front of JupyterLab when it comes back.

Thanks to Ariff for the homelab and for letting me pick my own way. If you are a beginner
too: break things in a homelab, not at work, and write down what you learn.
