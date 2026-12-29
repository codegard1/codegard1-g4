---
title: "Migrating from Gatsby to Next.js"
tags: ["nextjs", "gatsby", "react", "typescript"]
published: true
date: "2026-12-29"
---

This site now runs on [Next.js](https://nextjs.org) (App Router, React Server Components, and TypeScript) instead of Gatsby 4.

With the migration to Next.js 16, I wanted to keep everything that worked about the old site while cutting as many moving parts as possible:

- **Same URLs and content:** Every existing post URL, tag page, and redirect stayed intact. Posts are still plain Markdown files in the repo, now rendered through `unified` with build-time syntax highlighting from Shiki.
- **No more UI framework bloat:** Fluent UI, `react-helmet`, and Gatsby's GraphQL data layer are gone in favor of plain HTML, CSS custom properties, Next's built-in Metadata API, and a generated [sitemap](/sitemap.xml).
- **Simpler gallery and search:** The [Photo Gallery](/gallery) now uses `next/image` with a CSS grid and a native `<dialog>` lightbox, and [blog search](/blog/search) is server-rendered with MiniSearch on Netlify.
- **Automated smoke tests:** A Playwright suite now checks every route in CI, so future dependency updates shouldn't turn into multi-week debugging sessions.

The last Gatsby version of the site is still tagged in the [GitHub repo](https://github.com/codegard1/codegard1-g4) for posterity, _just_ in case I ever feel nostalgic for Webpack serialization warnings.
