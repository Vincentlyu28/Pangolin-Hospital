import { resolve } from "node:path";
export default {
  root: "web",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        doctor: resolve("web/index.html"),
        admin: resolve("web/admin.html"),
      },
    },
  },
  server: { fs: { strict: true, allow: [".", "../node_modules"] } },
};
