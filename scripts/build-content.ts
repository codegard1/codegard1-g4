import fs from "node:fs/promises";
import path from "node:path";
import { Feed } from "feed";
import matter from "gray-matter";
import { renderMarkdown, markdownToExcerpt } from "../netlify/functions/lib/markdown";
import { site } from "../src/config/site";
import { kebabCase, parseDate } from "../src/utils/format";

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, "content", "blog");
const DATA_DIR = path.join(ROOT, "content", "data");
const PUBLIC_DIR = path.join(ROOT, "public");
const MUSIC_OUT = path.join(ROOT, "src", "generated", "music.json");

export interface Release {
  title: string;
  artist: string;
  releaseDate: string | null;
  url: string | null;
  artwork: string | null;
  tracks: { title: string; url: string | null }[];
}

async function loadMusic(): Promise<Release[]> {
  const raw = await fs.readFile(path.join(DATA_DIR, "soundcloud.json"), "utf8");
  const tracks = JSON.parse(raw) as {
    artist: string;
    title: string;
    album: string;
    releasedate: string;
    trackurl: string;
    albumurl: string;
    artwork: string;
  }[];

  const clean = (v: string | undefined) => {
    const t = v?.trim();
    return t && t.toLowerCase() !== "n/a" ? t : null;
  };

  const releases = new Map<string, Release>();
  for (const t of tracks) {
    let release = releases.get(t.album);
    if (!release) {
      release = {
        title: t.album,
        artist: t.artist,
        releaseDate: clean(t.releasedate),
        url: clean(t.albumurl),
        artwork: clean(t.artwork) ? `/gallery/music/${t.artwork}` : null,
        tracks: [],
      };
      releases.set(t.album, release);
    }
    release.tracks.push({ title: t.title, url: clean(t.trackurl) });
  }
  return [...releases.values()];
}

interface FeedPost {
  slug: string;
  title: string;
  description?: string;
  date: Date;
  tags: string[];
  body: string;
}

async function loadPostsForFeeds(): Promise<FeedPost[]> {
  if (process.env.MONGODB_URI) {
    const { getDb } = await import("../netlify/functions/lib/db");
    const db = await getDb();
    const docs = await db
      .collection("posts")
      .find({ published: { $ne: false } })
      .sort({ date: -1 })
      .toArray();
    return docs.map((d) => ({
      slug: String(d.slug),
      title: String(d.title),
      description: d.description ? String(d.description) : undefined,
      date: parseDate(d.date as string | Date),
      tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
      body: String(d.body ?? ""),
    }));
  }

  let entries;
  try {
    entries = await fs.readdir(BLOG_DIR, { withFileTypes: true });
  } catch {
    return [];
  }

  const posts: FeedPost[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    try {
      const raw = await fs.readFile(path.join(BLOG_DIR, e.name, "index.md"), "utf8");
      const { data, content } = matter(raw);
      if (data.published === false) continue;
      const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
      posts.push({
        slug: e.name,
        title: String(data.title || e.name),
        description: data.description ? String(data.description) : undefined,
        date: data.date ? parseDate(data.date) : new Date(0),
        tags,
        body: content,
      });
    } catch {
      // skip missing
    }
  }
  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}

async function writeRssFeed(posts: FeedPost[]) {
  const feed = new Feed({
    title: site.title,
    description: site.description,
    id: `${site.url}/`,
    link: `${site.url}/`,
    language: "en",
    image: `${site.url}/images/icon.png`,
    favicon: `${site.url}/favicon.ico`,
    copyright: `© ${new Date().getFullYear()} ${site.author.name}`,
    updated: posts[0]?.date,
    feedLinks: { rss: `${site.url}/rss.xml` },
    author: { name: site.author.name, link: site.url },
  });

  for (const post of posts.slice(0, 20)) {
    const url = `${site.url}/${post.slug}`;
    const html = await renderMarkdown(post.body, `${site.url}/blog/${post.slug}`);
    feed.addItem({
      title: post.title,
      id: url,
      link: url,
      description: post.description || markdownToExcerpt(post.body, 300),
      content: html,
      date: post.date,
      category: post.tags.map((name) => ({ name })),
      author: [{ name: site.author.name, link: site.url }],
    });
  }

  await fs.writeFile(path.join(PUBLIC_DIR, "rss.xml"), feed.rss2(), "utf8");
}

async function writeSitemap(posts: FeedPost[]) {
  const tagSlugs = [...new Set(posts.flatMap((p) => p.tags.map(kebabCase)))];
  const pageCount = Math.max(1, Math.ceil(posts.length / site.postsPerPage));

  const urls = [
    "/",
    "/blog/posts",
    "/blog/tags",
    "/blog/search",
    "/gallery",
    "/gallery/instagram",
    "/gallery/microscope",
    "/gallery/shoes",
    "/music",
    "/blackjack",
    "/contact",
    ...Array.from({ length: pageCount }, (_, i) => `/blog/${i + 1}`),
    ...posts.map((p) => `/${p.slug}`),
    ...tagSlugs.map((t) => `/blog/tags/${t}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${site.url}${u}</loc></url>`).join("\n")}
</urlset>
`;
  await fs.writeFile(path.join(PUBLIC_DIR, "sitemap.xml"), xml, "utf8");
}

async function writeStaticMetadata() {
  const robots = `User-agent: *
Allow: /
Sitemap: ${site.url}/sitemap.xml
`;
  const manifest = JSON.stringify(
    {
      name: site.title,
      short_name: site.shortName,
      description: site.description,
      start_url: "/",
      display: "minimal-ui",
      background_color: site.themeColor,
      theme_color: site.themeColor,
      icons: [
        { src: "/images/icon.png", sizes: "512x512", type: "image/png" },
        { src: "/images/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    null,
    2
  );
  const redirects = `/blog /blog/1 301
/posts /blog/posts 301
/collection / 301
/* /index.html 200
`;

  await Promise.all([
    fs.writeFile(path.join(PUBLIC_DIR, "robots.txt"), robots, "utf8"),
    fs.writeFile(path.join(PUBLIC_DIR, "manifest.webmanifest"), manifest, "utf8"),
    fs.writeFile(path.join(PUBLIC_DIR, "_redirects"), redirects, "utf8"),
  ]);
}

async function main() {
  const [releases, posts] = await Promise.all([loadMusic(), loadPostsForFeeds()]);

  await fs.mkdir(path.dirname(MUSIC_OUT), { recursive: true });
  await fs.writeFile(MUSIC_OUT, JSON.stringify(releases), "utf8");

  await Promise.all([writeRssFeed(posts), writeSitemap(posts), writeStaticMetadata()]);
  console.log(`Generated music (${releases.length} releases) and static feeds (${posts.length} posts).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
