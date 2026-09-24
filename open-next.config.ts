import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// El sitio solo usa páginas estáticas (SSG) y rutas dinámicas sin revalidación:
// las páginas prerenderizadas se sirven desde los assets de Workers, sin R2 ni KV.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
