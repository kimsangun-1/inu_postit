import { createClient } from "@supabase/supabase-js";

/**
 * 서버 전용 Supabase Admin 클라이언트 (RLS 우회).
 * 시드 데이터 삽입 및 관리자/백엔드 전용 작업에만 사용해야 합니다.
 * 절대 클라이언트 컴포넌트에 import하지 마세요.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
