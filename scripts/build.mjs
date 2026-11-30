import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { guestStyles } from "../lib/guest-layout.mjs";

const path = new URL("../dist/index.html", import.meta.url);
const layout = await readFile(new URL("../lib/guest-layout.mjs", import.meta.url), "utf8");
const renderer = layout.split("// Shared renderer\n")[1]
  .replace(/^export /gm, "")
  .trimEnd()
  .split("\n")
  .map((line) => line ? "  " + line : "")
  .join("\n");
const html = (await readFile(path, "utf8"))
  .replace(/(<style id="guest-styles">)[\s\S]*?(<\/style>)/, (_, start, end) => start + guestStyles + end)
  .replace(/(  \/\/ BEGIN GUEST RENDERER\n)[\s\S]*?(  \/\/ END GUEST RENDERER)/, (_, start, end) =>
    start + renderer + "\n" + end);
await writeFile(path, html);
await build({
  entryPoints: ["lib/online.mjs"],
  outfile: "dist/online.js",
  bundle: true,
  format: "esm",
  target: ["chrome114", "safari16.4"],
  minify: true,
  legalComments: "inline"
});
