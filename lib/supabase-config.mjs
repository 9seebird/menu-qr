export function supabaseConfig(env = process.env) {
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  try {
    const address = new URL(url);
    if (!["http:", "https:"].includes(address.protocol) || address.username || address.password
      || address.pathname !== "/" || address.search || address.hash) return null;
    if (address.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(address.hostname)) return null;
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
      const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8"));
      if (payload.role !== "anon") return null;
    }
    return { url: address.origin, key };
  } catch {
    return null;
  }
}
