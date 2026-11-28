import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { getDb, type GalleryDoc, type PostDoc } from "../netlify/functions/lib/db";
import { parseDate } from "../src/utils/format";

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, "content", "blog");
const DATA_DIR = path.join(ROOT, "content", "data");
const PUBLIC_DIR = path.join(ROOT, "public");
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;

interface Frontmatter {
  title?: string;
  description?: string;
  date?: string | Date;
  tags?: string[] | string | null;
  published?: boolean;
}

function normalizeTags(tags: Frontmatter["tags"]): string[] {
  if (!tags) return [];
  const list = Array.isArray(tags) ? tags : [tags];
  return [...new Set(list.map((t) => String(t).trim()).filter(Boolean))];
}

async function seedPosts(): Promise<PostDoc[]> {
  const entries = await fs.readdir(BLOG_DIR, { withFileTypes: true });
  const posts: PostDoc[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const file = path.join(BLOG_DIR, slug, "index.md");
    let raw: string;
    try {
      raw = await fs.readFile(file, "utf8");
    } catch {
      continue;
    }

    const { data, content } = matter(raw);
    const fm = data as Frontmatter;
    posts.push({
      slug,
      title: fm.title?.trim() || slug,
      description: fm.description?.trim() || undefined,
      date: fm.date ? parseDate(fm.date).toISOString() : new Date(0).toISOString(),
      tags: normalizeTags(fm.tags),
      published: fm.published !== false,
      body: content,
    });
  }

  return posts;
}

async function seedGalleries(): Promise<GalleryDoc[]> {
  async function listFiles(collection: string) {
    const dir = path.join(PUBLIC_DIR, "gallery", collection);
    const names = (await fs.readdir(dir)).filter((n) => IMAGE_EXT.test(n)).sort();
    return names.map((name) => ({
      name,
      stem: name.replace(/\.[^.]+$/, ""),
      src: `/gallery/${collection}/${name}`,
    }));
  }

  const [instaFiles, microFiles, shoesFiles, instaRaw, microRaw] = await Promise.all([
    listFiles("instagram"),
    listFiles("microscope"),
    listFiles("shoes"),
    fs.readFile(path.join(DATA_DIR, "instagram.json"), "utf8"),
    fs.readFile(path.join(DATA_DIR, "microscope.json"), "utf8"),
  ]);

  const docs: GalleryDoc[] = [];

  const instaEntries = JSON.parse(instaRaw) as {
    title: string;
    creation_timestamp: string;
    name: string;
  }[];
  instaEntries.forEach((entry, idx) => {
    const file = instaFiles.find((f) => entry.name.startsWith(f.stem));
    if (!file) return;
    const title = entry.title?.trim() || null;
    docs.push({
      collection: "instagram",
      src: file.src,
      title,
      timestamp: entry.creation_timestamp,
      alt: title ?? `Instagram photo ${file.stem}`,
      order: idx,
    });
  });

  const microEntries = JSON.parse(microRaw) as {
    name: string;
    creation_timestamp: string;
    title: string | null;
  }[];
  const byName = new Map(microEntries.map((e) => [e.name, e]));
  microFiles.forEach((file, idx) => {
    const entry = byName.get(file.name);
    const title = entry?.title?.trim() || null;
    docs.push({
      collection: "microscope",
      src: file.src,
      title,
      timestamp: entry?.creation_timestamp ?? null,
      alt: title ?? `Microscope photo ${file.stem}`,
      order: idx,
    });
  });

  shoesFiles.forEach((file, idx) => {
    docs.push({
      collection: "shoes",
      src: file.src,
      title: null,
      timestamp: null,
      alt: `Shoe photo ${file.stem}`,
      order: idx,
    });
  });

  return docs;
}

async function main() {
  const db = await getDb();
  const [posts, galleryDocs] = await Promise.all([seedPosts(), seedGalleries()]);

  const postsCol = db.collection<PostDoc>("posts");
  await postsCol.createIndex({ slug: 1 }, { unique: true });
  await postsCol.createIndex({ date: -1 });
  for (const post of posts) {
    await postsCol.updateOne({ slug: post.slug }, { $set: post }, { upsert: true });
  }

  const galleryCol = db.collection<GalleryDoc>("gallery");
  await galleryCol.createIndex({ collection: 1, src: 1 }, { unique: true });
  for (const doc of galleryDocs) {
    await galleryCol.updateOne(
      { collection: doc.collection, src: doc.src },
      { $set: doc },
      { upsert: true }
    );
  }

  console.log(`Seeded MongoDB Atlas: ${posts.length} posts, ${galleryDocs.length} gallery photos.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
