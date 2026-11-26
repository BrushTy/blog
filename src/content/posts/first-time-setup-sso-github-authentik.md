---
title: "My first time setting up SSO with GitHub and authentik"
date: 2026-11-23
tags: [homelab, sso, oauth, oidc, authentik]
description: "SSO, OAuth and OIDC explained simply, and how one GitHub login now opens every app in the homelab."
cover: "/covers/sso.svg"
draft: true
---

<!--
DRAFT. Rewrite it in your own words, and fill in the [BRACKETS].
Do not include: client secrets, passwords, tokens, internal IPs, or screenshots that show any of them.
-->

## Why I am writing this

[One or two sentences: who you are, and how you started with this homelab. For example:
"I am new to homelabs. My friend Ariff gave me my first task..."]

My task sounded simple: **use one login for every app in the homelab.** It turned out
there was a lot I had to understand first. This post is a record of what I learned, from
someone who had no idea what OAuth was a week ago.

## The original problem: too many passwords

The homelab has a few web apps:

- **ArgoCD**: deploys apps to Kubernetes
- **Kontainer**: a container registry with a web UI
- **OpenBao**: where secrets are stored

Each one had its own login. ArgoCD used a single `admin` account that everyone shared. If
that password leaked, everyone was affected, and the logs could not show who did what.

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

## Why is authentik in the middle?

This was my first question: why not connect ArgoCD straight to GitHub?

The answer: **GitHub only speaks OAuth, not OIDC.** But ArgoCD, Kontainer and OpenBao all
want OIDC. So we put **authentik** in the middle as a translator:

```
GitHub (OAuth)  ->  authentik  ->  ArgoCD / Kontainer / OpenBao (OIDC)
```

authentik is called an **Identity Provider (IdP)**. It is like the guard at the entrance:
it checks who you are, then gives you a "pass" that every app understands.

A bonus: authentik can ask GitHub, "is this person in the admin team?" If not, they are
turned away. So to give or remove someone's access, you just change the team in GitHub.

## The login flow, step by step

```
1. I click "Login" in ArgoCD
2. ArgoCD sends me to authentik
3. authentik sends me to GitHub
4. I log in to GitHub
5. GitHub sends me back to authentik (to the "callback URL")
6. authentik checks: am I in the admin team? Yes.
7. authentik sends me back to ArgoCD with an ID token
8. ArgoCD reads the token: "group argocd-admins", so I get admin
```

## What I did myself

[Tell it in your own words. Example points:]

1. **Created an OAuth app in GitHub.** [What you filled in: app name, homepage URL, callback URL.]
2. **Saved the client ID and client secret.** The client ID is like the app's name (not
   secret). The client secret is like the app's password, so it must never go into git or
   be pasted into a chat.
   [A short story about pasting the client ID into the secret file by mistake, if you like.]
3. **Tested the login.** [How it felt to see your own name show up in ArgoCD.]

## When everything broke: the callback URL

This is the part that taught me the most.

A few days after the setup, the homelab moved to a new domain. Suddenly the GitHub login
showed this error:

> The `redirect_uri` is not associated with this application.

It turns out the **callback URL** is the "return address" after you log in. GitHub only
sends you back to an address that has been registered. When the domain changed, the old
return address no longer existed, so GitHub refused.

The fix: update the callback URL in the GitHub OAuth app's settings to the new domain.

> Like moving house without updating your address: the mail still goes to the old house.

## Terms I now understand

| Term | In short |
|---|---|
| Client ID | the app's name (public) |
| Client secret | the app's password (secret) |
| Callback / redirect URI | the return address after login |
| Scope | the permission being asked for, e.g. `read:org` |
| Access token | the key card (OAuth) |
| ID token | the ID card (OIDC) |
| Issuer | who issues the token |
| IdP | the guard who checks identity (authentik) |

## What I learned

- [One technical thing that gave you the biggest "aha!"]
- [One thing about how you learn: for example, it is fine to ask "eli5" many times]
- [What you want to explore next]

[Closing: thank Ariff, and encourage beginners reading this to try it too.]
