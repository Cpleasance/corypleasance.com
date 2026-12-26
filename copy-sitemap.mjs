import { copyFileSync } from "node:fs";

// Serve the full index at the conventional URL even when posts span multiple files.
copyFileSync("dist/sitemap-index.xml", "dist/sitemap.xml");
