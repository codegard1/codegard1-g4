import { handlePost } from "./lib/handlers";

export default async function handler(req: Request): Promise<Response> {
  try {
    const result = await handlePost(new URL(req.url));
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    console.error("GET /api/post error:", err);
    return Response.json({ error: "Failed to load post" }, { status: 500 });
  }
}

export const config = { path: "/api/post" };
