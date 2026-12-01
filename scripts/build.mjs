import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { escapeHtml, guestMenu, guestStyles, guestTabScript } from "../lib/guest-layout.mjs";
import { demoMenu } from "../lib/demo-menu.mjs";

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
    start + renderer + "\n" + end)
  .replace(/(  \/\/ BEGIN DEMO MENU\n)[\s\S]*?(  \/\/ END DEMO MENU)/, (_, start, end) =>
    start + "  const demoMenu = " + JSON.stringify(demoMenu, null, 2).replaceAll("\n", "\n  ") + ";\n" + end);
await writeFile(path, html);
const demoHtml = '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width, initial-scale=1">'
  + "<title>" + escapeHtml(demoMenu.name) + " 테스트 메뉴판</title>"
  + "<style>body{margin:0;background:#efedea}" + guestStyles + "</style></head><body>"
  + "<main>" + guestMenu(demoMenu) + "</main><script>" + guestTabScript + "</script></body></html>";
await writeFile(new URL("../dist/demo-menu.html", import.meta.url), demoHtml);
await build({
  entryPoints: ["lib/online.mjs"],
  outfile: "dist/online.js",
  bundle: true,
  format: "esm",
  target: ["chrome114", "safari16.4"],
  minify: true,
  legalComments: "inline"
});
