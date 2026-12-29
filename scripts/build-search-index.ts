import fs from "node:fs/promises";
import path from "node:path";
import { getAllPosts } from "../lib/posts.ts";
import {
  buildSearchIndexFromPosts,
  SEARCH_INDEX_PATH,
  type SearchIndexPayload,
} from "../lib/search.ts";

async function main() {
  const includeDrafts = process.argv.includes("--drafts");
  const posts = await getAllPosts({ includeDrafts });
  const { index, posts: summaries } = buildSearchIndexFromPosts(posts);
  const payload: SearchIndexPayload = {
    index: index.toJSON(),
    posts: summaries,
  };

  await fs.mkdir(path.dirname(SEARCH_INDEX_PATH), { recursive: true });
  await fs.writeFile(SEARCH_INDEX_PATH, JSON.stringify(payload), "utf8");
  console.log(
    `Generated search index (${summaries.length} posts) at ${path.relative(process.cwd(), SEARCH_INDEX_PATH)}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
