import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildInfo } from "./buildInfo.ts";
import { injectBingVerification } from "./src/lib/bingVerification";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "bing-site-verification",
      transformIndexHtml(html: string, ctx: { path: string }) {
        return injectBingVerification(
          html,
          process.env.VITE_BING_SITE_VERIFICATION,
          ctx.path
        );
      },
    },
    {
      name: "open-design-preview-campaign-pages",
      async closeBundle() {
        if (
          process.env.VERCEL_ENV !== "preview" ||
          process.env.VERCEL_GIT_COMMIT_REF !== "feature/jm-marketing-campaign-01-preview"
        ) {
          return;
        }
        try {
          const previewModuleUrl = pathToFileURL(
            resolve(process.cwd(), "scripts/campaign/open-preview.mjs")
          ).href;
          const previewModule = await import(/* @vite-ignore */ previewModuleUrl);
          previewModule.generateOpenDesignPreview({
            outDir: resolve(process.cwd(), "dist"),
            root: process.cwd(),
          });
        } catch (error) {
          this.error(`Open design preview generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
      },
    },
  ],
  define: buildInfo(),
  oxc: { define: buildInfo() },
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
  },
  resolve: {
    extensions: [".mjs", ".js", ".ts", ".jsx", ".tsx", ".json"],
  },
  optimizeDeps: {
    exclude: ["api/**"],
  },
  build: {
    rollupOptions: {
      external: ["api/**"],
      // Two HTML shells:
      // - index.html carries the landing-page SEO metadata and a canonical URL.
      // - app.html is the metadata-neutral shell for application routes, which
      //   are excluded from indexing via X-Robots-Tag and meta robots.
      input: {
        index: resolve(process.cwd(), "index.html"),
        app: resolve(process.cwd(), "app.html"),
      },
    },
  },
});
