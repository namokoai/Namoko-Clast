import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: "index.html",
        admin: "n7k4/index.html",
        studio: "p9x4m/index.html"
      }
    }
  }
});
