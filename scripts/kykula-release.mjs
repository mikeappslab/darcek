import { copyFileSync } from "node:fs";
// Keep the mapped database, attribution and visual reference available to site visitors.
for (const name of ["kykulaData.ts", "KYKULA.md", "Kykula-gallery.html"])
  copyFileSync(name, "dist/" + name);
