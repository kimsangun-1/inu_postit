import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * 현재 로그인한 구글/학교 계정(auth.users)과 연동된
 * 내 포스트잇 프로필 + 유니 포인트 지갑 + 거래 내역을 조회합니다.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        profile: null,
        wallet: { balance: 30, last_free_ticket_date: null },
        transactions: [],
      });
    }

    const admin = createAdminClient();

    const [{ data: profile }, { data: wallet }, { data: transactions }] =
      await Promise.all([
        admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        admin
          .from("point_wallets")
          .select("balance, last_free_ticket_date")
          .eq("user_id", user.id)
          .maybeSingle(),
        admin
          .from("point_transactions")
          .select("id, amount, tx_type, description, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    const email = user.email ?? "";
    const isInuEmail = email.toLowerCase().endsWith("@inu.ac.kr");

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email,
        name:
          (user.user_metadata?.full_name as string | undefined) ||
          (user.user_metadata?.name as string | undefined) ||
          email.split("@")[0] ||
          "인천대 학우",
        isInuEmail,
      },
      profile: profile ?? null,
      wallet: {
        balance: typeof wallet?.balance === "number" ? wallet.balance : 30,
        last_free_ticket_date: wallet?.last_free_ticket_date ?? null,
      },
      transactions: transactions ?? [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "내 정보 조회 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
