import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
    manifest: true,
    rolldownOptions: {
      input: [
        "client/style.css",
        "client/today.js",
        "client/session.js",
        "client/history.js",
      ],
    },
  },
});
