import fs from "node:fs/promises";
import path from "node:path";
import MiniSearch, { type AsPlainObject, type Options } from "minisearch";
import type { Post, PostSummary } from "./posts.ts";

export interface SearchDoc {
  slug: string;
  title: string;
  tags: string;
  excerpt: string;
  body: string;
}

export interface SearchIndexPayload {
  index: AsPlainObject;
  posts: PostSummary[];
}

export const SEARCH_INDEX_PATH = path.join(process.cwd(), "content", "data", "search-index.json");

export const SEARCH_INDEX_OPTIONS: Options<SearchDoc> = {
  idField: "slug",
  fields: ["title", "tags", "excerpt", "body"],
  searchOptions: {
    boost: { title: 4, tags: 3, excerpt: 2 },
    prefix: true,
    fuzzy: 0.15,
  },
};

function toPostSummary(post: Post): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    dateLong: post.dateLong,
    dateIso: post.dateIso,
    tags: post.tags,
    published: post.published,
    excerpt: post.excerpt,
  };
}

export function buildSearchIndexFromPosts(posts: Post[]): {
  index: MiniSearch<SearchDoc>;
  posts: PostSummary[];
} {
  const index = new MiniSearch<SearchDoc>(SEARCH_INDEX_OPTIONS);
  index.addAll(
    posts.map((p) => ({
      slug: p.slug,
      title: p.title,
      tags: p.tags.join(" "),
      excerpt: p.excerpt,
      body: p.body,
    }))
  );
  return { index, posts: posts.map(toPostSummary) };
}

interface LoadedSearch {
  index: MiniSearch<SearchDoc>;
  bySlug: Map<string, PostSummary>;
}

let prodSearchPromise: Promise<LoadedSearch> | null = null;

async function readSearchIndex(): Promise<LoadedSearch> {
  const raw = await fs.readFile(SEARCH_INDEX_PATH, "utf8");
  const payload = JSON.parse(raw) as SearchIndexPayload;
  const index = MiniSearch.loadJS<SearchDoc>(payload.index, SEARCH_INDEX_OPTIONS);
  const bySlug = new Map(payload.posts.map((p) => [p.slug, p]));
  return { index, bySlug };
}

function loadSearch(): Promise<LoadedSearch> {
  if (process.env.NODE_ENV !== "production") {
    return readSearchIndex();
  }
  prodSearchPromise ??= readSearchIndex().catch((err) => {
    prodSearchPromise = null;
    throw err;
  });
  return prodSearchPromise;
}

/** Full-text search over visible posts; results ordered by relevance. */
export async function searchPosts(query: string): Promise<PostSummary[]> {
  const q = query.trim();
  if (!q) return [];
  const { index, bySlug } = await loadSearch();
  return index
    .search(q)
    .map((r) => bySlug.get(r.id as string))
    .filter((p): p is PostSummary => p !== undefined);
}
