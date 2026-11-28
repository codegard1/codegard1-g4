import { useEffect, useState } from "react";
import musicReleases from "../generated/music.json";
import { site } from "../config/site";
import { kebabCase } from "../utils/format";

export interface Post {
  slug: string;
  title: string;
  description?: string;
  dateIso: string;
  dateLong: string;
  dateTimestamp: number;
  tags: string[];
  published: boolean;
  excerpt: string;
}

export interface PostDetail extends Post {
  html: string;
}

export interface TagSummary {
  tag: string;
  slug: string;
  count: number;
  lastPostDate: string;
}

export const galleryCollections = ["instagram", "microscope", "shoes"] as const;
export type GalleryCollection = (typeof galleryCollections)[number];

export interface GalleryPhoto {
  src: string;
  title: string | null;
  timestamp: string | null;
  dateLabel: string | null;
  alt: string;
}

export interface GalleryInfo {
  slug: GalleryCollection;
  name: string;
  emoji: string;
  blurb: string;
}

export const galleryInfo: Record<GalleryCollection, GalleryInfo> = {
  instagram: {
    slug: "instagram",
    name: "Instagram Feed",
    emoji: "🤳",
    blurb: "Selection of images from my own Instagram feed.",
  },
  microscope: {
    slug: "microscope",
    name: "Microscope",
    emoji: "🔬",
    blurb: "Photos of small things up close",
  },
  shoes: {
    slug: "shoes",
    name: "Shoes",
    emoji: "👞",
    blurb:
      "I notice shoes fairly often, and when I see an abandoned pair, or, more often, a single, I always take a moment to imagine how it might have ended up there. This is my collection of discarded shoe photos.",
  },
};

export interface Release {
  title: string;
  artist: string;
  releaseDate: string | null;
  url: string | null;
  artwork: string | null;
  tracks: { title: string; url: string | null }[];
}

export function useApi<T>(url: string | null): {
  data: T | null;
  loading: boolean;
  error: string | null;
} {
  const [state, setState] = useState<{
    data: T | null;
    loading: boolean;
    error: string | null;
  }>({
    data: null,
    loading: url !== null,
    error: null,
  });

  useEffect(() => {
    if (!url) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });

    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error || `Request failed (${res.status})`);
        }
        return json as T;
      })
      .then((data) => {
        setState({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setState({
          data: null,
          loading: false,
          error: err instanceof Error ? err.message : "Failed to load data",
        });
      });

    return () => controller.abort();
  }, [url]);

  return state;
}

export function tagSlug(tag: string): string {
  return kebabCase(tag);
}

export function paginatePosts(
  posts: Post[],
  page: number
): { posts: Post[]; numPages: number } {
  const numPages = Math.max(1, Math.ceil(posts.length / site.postsPerPage));
  const start = (page - 1) * site.postsPerPage;
  return { posts: posts.slice(start, start + site.postsPerPage), numPages };
}

export function computeTags(posts: Post[]): TagSummary[] {
  const map = new Map<string, TagSummary>();
  for (const post of posts) {
    for (const tag of post.tags) {
      const existing = map.get(tag);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(tag, { tag, slug: tagSlug(tag), count: 1, lastPostDate: post.dateIso });
      }
    }
  }
  return [...map.values()].sort((a, b) => a.tag.localeCompare(b.tag));
}

export function isGalleryCollection(value: string): value is GalleryCollection {
  return (galleryCollections as readonly string[]).includes(value);
}

export function getReleases(): Release[] {
  return musicReleases as Release[];
}
