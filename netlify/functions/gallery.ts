import { handleGallery } from "./lib/handlers";

export default async function handler(req: Request): Promise<Response> {
  try {
    const result = await handleGallery(new URL(req.url));
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    console.error("GET /api/gallery error:", err);
    return Response.json({ error: "Failed to load gallery" }, { status: 500 });
  }
}

export const config = { path: "/api/gallery" };
