import { MongoClient, type Db } from "mongodb";

export interface PostDoc {
  slug: string;
  title: string;
  description?: string;
  date: string | Date;
  tags: string[];
  published: boolean;
  body: string;
}

export interface GalleryDoc {
  collection: "instagram" | "microscope" | "shoes";
  src: string;
  title: string | null;
  timestamp: string | null;
  alt: string;
  order?: number;
}

let clientPromise: Promise<MongoClient> | null = null;

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured.");
  }

  if (!clientPromise) {
    const client = new MongoClient(uri);
    clientPromise = client.connect();
  }

  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "codegard1");
}
