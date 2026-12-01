import { createHash } from "node:crypto";
import { escapeHtml, guestMenu, guestStyles, guestTabScript } from "../lib/guest-layout.mjs";
import { cleanSlug, normalizeMenu } from "../lib/menu-site.mjs";
import { supabaseConfig } from "../lib/supabase-config.mjs";

const scriptHash = createHash("sha256").update(guestTabScript).digest("base64");
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'sha256-" + scriptHash + "'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff"
};

function page(title, content, status = 200) {
  return new Response('<!doctype html><html lang="ko"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + "<title>" + escapeHtml(title) + "</title>"
    + '<style>body{margin:0;background:#efedea}[hidden]{display:none!important}'
    + '.menu-message{max-width:560px;margin:64px auto;padding:0 22px;font-family:system-ui,sans-serif}'
    + guestStyles + "</style></head><body><main>" + content + "</main>"
    + "<script>" + guestTabScript + "</script></body></html>", { status, headers });
}

function message(text, status) {
  return page(text, '<h1 class="menu-message">' + escapeHtml(text) + "</h1>", status);
}

export async function GET(request) {
  const url = new URL(request.url);
  const slug = cleanSlug(url.searchParams.get("slug"));
  if (!slug) return message("메뉴판을 찾을 수 없어요.", 404);
  const config = supabaseConfig();
  if (!config) return message("메뉴판에 잠시 연결할 수 없어요.", 503);
  try {
    const lookup = new URL("/rest/v1/rpc/get_published_menu", config.url);
    const requestHeaders = { apikey: config.key, "Content-Type": "application/json" };
    if (!config.key.startsWith("sb_publishable_")) requestHeaders.Authorization = "Bearer " + config.key;
    const response = await fetch(lookup, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify({ menu_slug: slug }),
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return message("메뉴판에 잠시 연결할 수 없어요.", 503);
    const row = await response.json();
    if (!row) return message("아직 공개된 메뉴판이 없어요.", 404);
    const menu = normalizeMenu(row);
    const table = url.searchParams.get("table")?.trim().slice(0, 24) ?? "";
    return page(menu.name + " 메뉴판", guestMenu(menu, menu.design, table));
  } catch {
    return message("메뉴판에 잠시 연결할 수 없어요.", 503);
  }
}
