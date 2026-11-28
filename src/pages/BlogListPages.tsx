import { Link, useParams } from "react-router-dom";
import { useDocumentTitle } from "../components/Layout";
import PageButtons from "../components/PageButtons";
import PostList from "../components/PostList";
import TagLinks from "../components/TagLinks";
import { computeTags, paginatePosts, useApi, type Post } from "../data/content";
import NotFoundPage from "./NotFoundPage";

export function BlogListPage() {
  const { page = "1" } = useParams<{ page: string }>();
  const valid = /^\d+$/.test(page);
  const current = valid ? Number(page) : 0;
  const { data, loading, error } = useApi<{ posts: Post[] }>("/api/posts");

  const allPosts = data?.posts ?? [];
  const { posts, numPages } = paginatePosts(allPosts, Math.max(1, current));
  const isNotFound = !loading && (!valid || current < 1 || current > numPages);
  useDocumentTitle(loading || isNotFound ? undefined : `Blog: Page ${current}`);

  if (loading) return <p>Loading posts…</p>;
  if (error) return <p>Error loading posts: {error}</p>;
  if (isNotFound) return <NotFoundPage />;

  return (
    <>
      <PostList posts={posts} />
      <PageButtons numPages={numPages} currentPage={current} />
    </>
  );
}

export function PostsIndexPage() {
  useDocumentTitle("All Blog Posts");
  const { data, loading, error } = useApi<{ posts: Post[] }>("/api/posts");

  if (loading) return <p>Loading posts…</p>;
  if (error) return <p>Error loading posts: {error}</p>;

  const posts = data?.posts ?? [];

  return (
    <>
      <h2>
        <Link to="/blog/1">Blog</Link>
      </h2>
      <h4>All Posts</h4>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="nowrap">
              Date
            </th>
            <th scope="col">Published</th>
            <th scope="col">Tags</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.slug}>
              <td>
                <Link to={`/${post.slug}`}>{post.title}</Link>
              </td>
              <td className="nowrap">
                <time dateTime={post.dateIso}>{post.dateIso}</time>
              </td>
              <td>{post.published ? "Yes" : "No"}</td>
              <td>
                <TagLinks tags={post.tags} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function TagsIndexPage() {
  useDocumentTitle("All Blog Post Tags");
  const { data, loading, error } = useApi<{ posts: Post[] }>("/api/posts");

  if (loading) return <p>Loading tags…</p>;
  if (error) return <p>Error loading tags: {error}</p>;

  const tags = computeTags(data?.posts ?? []);

  return (
    <>
      <h2>
        <Link to="/blog/1">Blog</Link>
      </h2>
      <h4>All Post Tags</h4>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="nowrap">
              Post Count
            </th>
            <th scope="col" className="nowrap">
              Last Post
            </th>
          </tr>
        </thead>
        <tbody>
          {tags.map((t) => (
            <tr key={t.slug}>
              <td>
                <Link to={`/blog/tags/${t.slug}`}>{t.tag}</Link>
              </td>
              <td>{t.count}</td>
              <td className="nowrap">{t.lastPostDate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function TagPostsPage() {
  const { tag } = useParams<{ tag: string }>();
  const { data, loading, error } = useApi<{ posts: Post[] }>(
    tag ? `/api/posts?tag=${encodeURIComponent(tag)}` : null
  );
  const posts = data?.posts ?? [];
  const matchedTag = posts[0]?.tags.find(
    (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-") === tag
  ) ?? tag;
  useDocumentTitle(posts.length > 0 ? `Tags: ${matchedTag}` : undefined);

  if (loading) return <p>Loading posts…</p>;
  if (error) return <p>Error loading posts: {error}</p>;
  if (posts.length === 0) return <NotFoundPage />;

  const header = `${posts.length} post${posts.length === 1 ? "" : "s"} tagged with "${matchedTag}"`;

  return (
    <>
      <h2>{header}</h2>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="nowrap">
              Date
            </th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.slug}>
              <td>
                <Link to={`/${post.slug}`}>{post.title}</Link>
              </td>
              <td className="nowrap">
                <time dateTime={post.dateIso}>{post.dateIso}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <Link to="/blog/tags">All tags</Link>
      </p>
    </>
  );
}
