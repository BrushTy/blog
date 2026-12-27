---
title: "Hello, my first blog post"
date: 2026-11-23
tags: [intro]
description: "A short hello, and how this blog is built and deployed."
cover: "/covers/hello.svg"
---

Hi, and welcome. This blog is where I write down what I learn about homelabs: Kubernetes,
SSO, container registries, GitOps and more.

I am writing as a beginner. I hope these notes help anyone who is starting out in the same
place.

This blog itself runs on the homelab: every time I push, GitHub Actions builds an image and
pushes it to GitHub's container registry, and ArgoCD runs it on the homelab's cluster.

Update 14 Dec: this blog now lives at brushty.nzh.re.

Update 27 Dec: it has a shorter address, bty.nzh.re. The old one still works.
