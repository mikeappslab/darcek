import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
const result = await build({
  base: "./",
  build: {
    write: false,
    assetsInlineLimit: 2000000,
    rolldownOptions: { output: { codeSplitting: false } },
    chunkSizeWarningLimit: 6000,
  },
});
const outputs = result.output;
const js = outputs.filter((x) => x.type === "chunk");
if (js.length !== 1) throw Error("Offline build needs a single chunk");
const cover =
  "data:image/png;base64," + readFileSync("public/cover.png", "base64");
if (outputs.some((x) => x.fileName.endsWith(".mp3")))
  throw Error("Offline audio was not inlined");
const css = outputs
  .find((x) => x.fileName.endsWith(".css"))
  .source.replaceAll("../cover.png", () => cover);
const html = readFileSync("index.html", "utf8")
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    /<script[^>]+src="\/main.ts"><\/script>/,
    () =>
      '<script type="module">' +
      js[0].code.replaceAll("</script", "<\\/script") +
      "</script>",
  );
writeFileSync("Jurko.html", html);
