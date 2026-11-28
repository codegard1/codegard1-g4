import { handlePosts } from "./lib/handlers";

export default async function handler(req: Request): Promise<Response> {
  try {
    const result = await handlePosts(new URL(req.url));
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    console.error("GET /api/posts error:", err);
    return Response.json({ error: "Failed to load posts" }, { status: 500 });
  }
}

export const config = { path: "/api/posts" };
