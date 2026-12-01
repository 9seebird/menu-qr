import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { GET as config } from "../api/config.js";
import { GET as publicMenu } from "../api/public-menu.js";

const port = Number(process.env.PORT || 8794);
const origin = "http://127.0.0.1:" + port;
const files = new Map([
  ["/studio", ["index.html", "text/html"]],
  ["/online.js", ["online.js", "text/javascript"]],
  ["/sample-menu.html", ["sample-menu.html", "text/html"]],
  ["/sample-menu-photo.html", ["sample-menu-photo.html", "text/html"]],
  ["/demo-menu.html", ["demo-menu.html", "text/html"]]
]);

async function respond(url) {
  if (url.pathname === "/") return Response.redirect(origin + "/studio", 302);
  if (url.pathname === "/api/config") return config();
  const file = files.get(url.pathname);
  if (file) {
    const [name, type] = file;
    const body = await readFile(new URL("../dist/" + name, import.meta.url));
    return new Response(body, { headers: { "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store" } });
  }
  if (/^\/[a-z0-9-]{3,40}$/.test(url.pathname)) {
    url.searchParams.set("slug", url.pathname.slice(1));
    return publicMenu(new Request(url));
  }
  return new Response("Not found", { status: 404 });
}

createServer(async (request, response) => {
  try {
    const result = request.method === "GET" || request.method === "HEAD"
      ? await respond(new URL(request.url, origin))
      : new Response("Method not allowed", { status: 405 });
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(request.method === "HEAD" ? undefined : Buffer.from(await result.arrayBuffer()));
  } catch {
    response.writeHead(500).end("Local preview failed");
  }
}).listen(port, "127.0.0.1", () => console.log("Menu studio " + origin + "/studio"));
