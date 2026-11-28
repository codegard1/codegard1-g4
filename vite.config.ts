import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { handleGallery, handlePost, handlePosts } from "./netlify/functions/lib/handlers";

function localApiMiddleware(): Plugin {
  return {
    name: "local-api-middleware",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        const url = new URL(req.url, "http://localhost");
        try {
          let result: { status: number; body: unknown } | null = null;
          if (url.pathname === "/api/posts") result = await handlePosts(url);
          else if (url.pathname === "/api/post") result = await handlePost(url);
          else if (url.pathname === "/api/gallery") result = await handleGallery(url);

          if (!result) return next();
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result.body));
        } catch (err) {
          console.error(`Local API error (${url.pathname}):`, err);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : "Internal server error",
            })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.MONGODB_URI && !process.env.MONGODB_URI) {
    process.env.MONGODB_URI = env.MONGODB_URI;
  }
  if (env.MONGODB_DB && !process.env.MONGODB_DB) {
    process.env.MONGODB_DB = env.MONGODB_DB;
  }

  return {
    plugins: [react(), localApiMiddleware()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: 3000,
    },
    preview: {
      port: 3200,
    },
  };
});
