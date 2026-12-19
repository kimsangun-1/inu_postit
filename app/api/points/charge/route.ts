import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface ChargeRequestBody {
  packId: "starter_30" | "campus_100";
  demoCurrentBalance?: number;
}

const PACKS = {
  starter_30: {
    points: 30,
    priceLabel: "1,900원",
    description: "스타터 팩 유니 포인트 가상 충전 (+30P)",
  },
  campus_100: {
    points: 100,
    priceLabel: "4,900원",
    description: "캠퍼스 인기 팩 유니 포인트 가상 충전 (+100P)",
  },
} as const;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChargeRequestBody;
    const pack = PACKS[body.packId];

    if (!pack) {
      return NextResponse.json(
        { error: "유효하지 않은 상품입니다." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const nowIso = new Date().toISOString();

    if (user) {
      const admin = createAdminClient();
      const { data: wallet } = await admin
        .from("point_wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      const newBalance = (wallet?.balance ?? 30) + pack.points;

      await admin.from("point_wallets").upsert(
        {
          user_id: user.id,
          balance: newBalance,
        },
        { onConflict: "user_id" }
      );

      await admin.from("point_transactions").insert({
        user_id: user.id,
        amount: pack.points,
        tx_type: "virtual_charge",
        description: pack.description,
      });

      return NextResponse.json({
        ok: true,
        balance: newBalance,
        transaction: {
          id: `tx-${Date.now()}`,
          amount: pack.points,
          type: "virtual_charge",
          description: pack.description,
          created_at: nowIso,
        },
      });
    }

    // 비로그인 과제 시연용 가상 충전 응답
    const newBalance = (body.demoCurrentBalance ?? 30) + pack.points;
    return NextResponse.json({
      ok: true,
      demo: true,
      balance: newBalance,
      transaction: {
        id: `demo-tx-${Date.now()}`,
        amount: pack.points,
        type: "virtual_charge",
        description: pack.description,
        created_at: nowIso,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "충전 처리 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
