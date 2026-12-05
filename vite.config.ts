import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.env",
        "*.{crt,pem,key,p12,pfx,cer,der}",
        ".npmrc",
        ".yarnrc.yml",
        "**/.git/**",
        "**/local-sync-config.json",
      ],
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    minify: "terser",
    rolldownOptions: {
      input: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      experimental: { attachDebugInfo: "none" },
      output: {
        format: "es",
        codeSplitting: false,
        entryFileNames: "universal-heatmap-card.js",
        comments: { legal: true },
      },
    },
  },
});
