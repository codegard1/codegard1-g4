import { Link, useParams } from "react-router-dom";
import Bio from "../components/Bio";
import { useDocumentTitle } from "../components/Layout";
import TagLinks from "../components/TagLinks";
import { useApi, type PostDetail } from "../data/content";
import NotFoundPage from "./NotFoundPage";

interface PostResponse {
  post: PostDetail;
  older: { slug: string; title: string } | null;
  newer: { slug: string; title: string } | null;
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, error } = useApi<PostResponse>(
    slug ? `/api/post?slug=${encodeURIComponent(slug)}` : null
  );
  useDocumentTitle(data?.post.title);

  if (loading) return <p>Loading post…</p>;
  if (error || !data) return <NotFoundPage />;

  const { post, older, newer } = data;

  return (
    <>
      <article itemScope itemType="http://schema.org/Article">
        <header className="post-header">
          <h3 itemProp="headline">{post.title}</h3>
          <h4>
            <time dateTime={post.dateIso}>{post.dateLong}</time>
          </h4>
          <h5>
            tags:&nbsp;
            <TagLinks tags={post.tags} />
          </h5>
          {!post.published && <p className="accent-link">Draft (not published)</p>}
        </header>
        <Bio />
        <section itemProp="articleBody" dangerouslySetInnerHTML={{ __html: post.html }} />
        <hr />
      </article>
      <nav className="post-nav" aria-label="Adjacent posts">
        <ul>
          <li>
            {newer && (
              <Link to={`/${newer.slug}`} rel="prev">
                ← {newer.title}
              </Link>
            )}
          </li>
          <li>
            <Link to="/blog/posts">Index</Link>
          </li>
          <li>
            {older && (
              <Link to={`/${older.slug}`} rel="next">
                {older.title} →
              </Link>
            )}
          </li>
        </ul>
      </nav>
    </>
  );
}
