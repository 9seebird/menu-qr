import { supabaseConfig } from "../lib/supabase-config.mjs";

export function GET() {
  const config = supabaseConfig();
  return Response.json(config ?? { error: "온라인 메뉴판 연결 설정이 필요합니다." }, {
    status: config ? 200 : 503,
    headers: { "Cache-Control": "no-store" }
  });
}
