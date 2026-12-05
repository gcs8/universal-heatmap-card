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
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "universal-heatmap-card.js",
    },
    rolldownOptions: {
      output: {
        codeSplitting: false,
        comments: {
          legal: true,
        },
      },
    },
  },
});
