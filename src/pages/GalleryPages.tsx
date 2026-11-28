import { Link, useParams } from "react-router-dom";
import ExternalLink from "../components/ExternalLink";
import GalleryViewer from "../components/GalleryViewer";
import { useDocumentTitle } from "../components/Layout";
import { social } from "../config/site";
import {
  galleryCollections,
  galleryInfo,
  isGalleryCollection,
  useApi,
  type GalleryCollection,
  type GalleryPhoto,
} from "../data/content";
import NotFoundPage from "./NotFoundPage";

export function GalleryIndexPage() {
  useDocumentTitle("Gallery");
  const { data, loading, error } = useApi<{ counts: Record<GalleryCollection, number> }>(
    "/api/gallery"
  );
  const counts = data?.counts;

  return (
    <>
      <h2>
        <Link to="/gallery">Gallery</Link>
      </h2>
      <h4>Amateur Photography by Yours Truly</h4>
      {loading && <p>Loading gallery counts…</p>}
      {error && <p>Error loading gallery: {error}</p>}
      {galleryCollections.map((c) => (
        <h5 key={c}>
          <span aria-hidden="true">{galleryInfo[c].emoji}</span>&nbsp;
          <Link to={`/gallery/${c}`}>{galleryInfo[c].name}</Link>
          {counts ? <>&nbsp;({counts[c]})</> : null}
        </h5>
      ))}
    </>
  );
}

export function GalleryCollectionPage() {
  const { collection } = useParams<{ collection: string }>();
  const valid = collection !== undefined && isGalleryCollection(collection);
  const info = valid ? galleryInfo[collection] : null;
  useDocumentTitle(info ? `Gallery: ${info.name}` : undefined);

  const { data, loading, error } = useApi<{ photos: GalleryPhoto[] }>(
    valid ? `/api/gallery?collection=${encodeURIComponent(collection)}` : null
  );

  if (!valid || !info) return <NotFoundPage />;

  const photos = data?.photos ?? [];

  return (
    <>
      <h2>
        <Link to="/gallery">Gallery</Link>
      </h2>
      <h4>{info.name}</h4>
      {collection === "instagram" ? (
        <p>
          Selection of images from my own{" "}
          <ExternalLink href={social.instagram.url}>Instagram feed</ExternalLink>.
        </p>
      ) : (
        <p>{info.blurb}</p>
      )}
      {loading ? (
        <p>Loading photos…</p>
      ) : error ? (
        <p>Error loading photos: {error}</p>
      ) : (
        <>
          <p>
            <small>{photos.length} photos</small>
          </p>
          <GalleryViewer photos={photos} />
        </>
      )}
    </>
  );
}
