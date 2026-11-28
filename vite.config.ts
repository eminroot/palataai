import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { admissions } from "./server/admissions";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: "ward-admissions",
    configureServer(server) { server.middlewares.use(admissions); },
    configurePreviewServer(server) { server.middlewares.use(admissions); },
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: { port: 8080, fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.ward-data/**", "**/*.sqlite*"] } },
  preview: { port: 8080 },
  publicDir: mode === "ward-server" ? false : "public",
  build: {
    // Off in production: source maps would serve the whole original source to every
    // visitor. Kept in development, where they are what makes debugging work.
    sourcemap: mode === "development",
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: mode === "ward-server" ? undefined : {
          vendor: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
}));
