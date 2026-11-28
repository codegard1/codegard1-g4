import { formatIsoDate, formatLongDate, kebabCase, parseDate } from "../../../src/utils/format";
import { getDb, type GalleryDoc, type PostDoc } from "./db";
import { markdownToExcerpt, renderMarkdown } from "./markdown";

const includeDrafts = process.env.NODE_ENV !== "production";

function toPostSummary(doc: PostDoc) {
  const date = doc.date ? parseDate(doc.date) : new Date(0);
  return {
    slug: doc.slug,
    title: doc.title,
    description: doc.description,
    dateIso: formatIsoDate(date),
    dateLong: formatLongDate(date),
    dateTimestamp: date.getTime(),
    tags: doc.tags ?? [],
    published: doc.published !== false,
    excerpt: doc.description || markdownToExcerpt(doc.body, 300),
  };
}

export async function handlePosts(url: URL): Promise<{ status: number; body: unknown }> {
  const db = await getDb();
  const collection = db.collection<PostDoc>("posts");

  const filter: Record<string, unknown> = includeDrafts ? {} : { published: { $ne: false } };
  const query = url.searchParams.get("q")?.trim();
  const tag = url.searchParams.get("tag")?.trim();

  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ title: regex }, { tags: regex }, { description: regex }, { body: regex }];
  }

  const docs = await collection.find(filter).sort({ date: -1 }).toArray();
  let summaries = docs.map(toPostSummary).sort((a, b) => b.dateTimestamp - a.dateTimestamp);

  if (tag) {
    const targetSlug = kebabCase(tag);
    summaries = summaries.filter((p) => p.tags.some((t) => kebabCase(t) === targetSlug));
  }

  return { status: 200, body: { posts: summaries } };
}

export async function handlePost(url: URL): Promise<{ status: number; body: unknown }> {
  const slug = url.searchParams.get("slug")?.trim();
  if (!slug) {
    return { status: 400, body: { error: "Missing slug parameter" } };
  }

  const db = await getDb();
  const collection = db.collection<PostDoc>("posts");
  const filter = includeDrafts ? {} : { published: { $ne: false } };

  const docs = await collection
    .find(filter, { projection: { slug: 1, title: 1, date: 1 } })
    .toArray();
  const sorted = docs
    .map((d) => ({ slug: d.slug, title: d.title, ts: parseDate(d.date).getTime() }))
    .sort((a, b) => b.ts - a.ts);

  const index = sorted.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return { status: 404, body: { error: "Post not found" } };
  }

  const doc = await collection.findOne({ slug, ...filter });
  if (!doc) {
    return { status: 404, body: { error: "Post not found" } };
  }

  const html = await renderMarkdown(doc.body, `/blog/${doc.slug}`);
  const summary = toPostSummary(doc);

  return {
    status: 200,
    body: {
      post: { ...summary, html },
      newer: index > 0 ? { slug: sorted[index - 1].slug, title: sorted[index - 1].title } : null,
      older:
        index < sorted.length - 1
          ? { slug: sorted[index + 1].slug, title: sorted[index + 1].title }
          : null,
    },
  };
}

const galleryDateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatGalleryDate(timestamp: string | null): string | null {
  if (!timestamp) return null;
  const d = new Date(timestamp);
  return Number.isNaN(d.getTime()) ? null : galleryDateFormatter.format(d);
}

export async function handleGallery(url: URL): Promise<{ status: number; body: unknown }> {
  const db = await getDb();
  const col = db.collection<GalleryDoc>("gallery");
  const collectionName = url.searchParams.get("collection")?.trim();

  if (!collectionName) {
    const countsAgg = await col
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$collection", count: { $sum: 1 } } },
      ])
      .toArray();

    const counts: Record<string, number> = { instagram: 0, microscope: 0, shoes: 0 };
    for (const row of countsAgg) {
      counts[row._id] = row.count;
    }
    return { status: 200, body: { counts } };
  }

  if (!["instagram", "microscope", "shoes"].includes(collectionName)) {
    return { status: 404, body: { error: "Gallery collection not found" } };
  }

  const docs = await col
    .find({ collection: collectionName as GalleryDoc["collection"] })
    .sort({ timestamp: -1, order: 1, src: 1 })
    .toArray();

  const photos = docs.map((d) => ({
    src: d.src,
    title: d.title,
    timestamp: d.timestamp,
    dateLabel: formatGalleryDate(d.timestamp),
    alt: d.alt,
  }));

  return { status: 200, body: { photos } };
}
