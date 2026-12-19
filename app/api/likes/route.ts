import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";

interface LikeRequestBody {
  targetProfileId: string;
  campusSlug?: string;
  demoPoints?: number;
}

const LIKE_COST_POINTS = 10;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LikeRequestBody;
    const {
      targetProfileId,
      campusSlug = "inu",
      demoPoints = 30,
    } = body;

    if (!targetProfileId) {
      return NextResponse.json(
        { error: "대상 프로필 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const dummyTarget = INU_DUMMY_PROFILES.find(
      (profile) => profile.id === targetProfileId
    );

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let remainingPoints = demoPoints;

    // 1. 유니 포인트 10P 차감 및 원장 기록
    if (user) {
      const admin = createAdminClient();
      const { data: wallet } = await admin
        .from("point_wallets")
        .select("user_id, balance")
        .eq("user_id", user.id)
        .maybeSingle();

      const currentBalance =
        typeof wallet?.balance === "number" ? wallet.balance : 30;

      if (!wallet) {
        await admin.from("point_wallets").insert({
          user_id: user.id,
          balance: 30,
        });
        await admin.from("point_transactions").insert({
          user_id: user.id,
          amount: 30,
          tx_type: "welcome_bonus",
          description: "INU 포스트잇 소개팅 가입 환영 유니 포인트",
        });
      }

      if (currentBalance < LIKE_COST_POINTS) {
        return NextResponse.json(
          {
            code: "INSUFFICIENT_POINTS",
            error: "보유 유니 포인트가 부족합니다.",
            required: LIKE_COST_POINTS,
            balance: currentBalance,
          },
          { status: 402 }
        );
      }

      remainingPoints = currentBalance - LIKE_COST_POINTS;

      const { error: walletUpdateError } = await admin
        .from("point_wallets")
        .upsert(
          {
            user_id: user.id,
            balance: remainingPoints,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (walletUpdateError) {
        return NextResponse.json(
          { error: `유니 포인트 차감 실패: ${walletUpdateError.message}` },
          { status: 500 }
        );
      }

      await admin.from("point_transactions").insert({
        user_id: user.id,
        amount: -LIKE_COST_POINTS,
        tx_type: "send_like",
        description: `호감 보내기 유니 포인트 10P 사용 (${dummyTarget?.nickname ?? "학우"})`,
      });
    } else {
      // 비로그인 시연 모드: 클라이언트 잔액 기준 10P 차감
      if (demoPoints < LIKE_COST_POINTS) {
        return NextResponse.json(
          {
            code: "INSUFFICIENT_POINTS",
            error: "보유 유니 포인트가 부족합니다.",
            required: LIKE_COST_POINTS,
            balance: demoPoints,
          },
          { status: 402 }
        );
      }
      remainingPoints = demoPoints - LIKE_COST_POINTS;
    }

    // 2. 더미 학우 대상: 양방향 10P 호감 교환 시뮬레이션
    // (시연용 3명은 상대도 즉시 10P 호감 수락, 그 외 더미 13명은 60% 확률로 10P 상호 수락)
    if (dummyTarget) {
      const partnerAlsoLikedWith10P = dummyTarget.guaranteed_match
        ? true
        : Math.random() < 0.6;

      let matchId = `demo-match-${dummyTarget.id.slice(-4)}`;

      if (user) {
        try {
          const admin = createAdminClient();
          await admin.from("likes").insert({
            campus_slug: campusSlug,
            sender_id: user.id,
            receiver_id: targetProfileId,
            status: partnerAlsoLikedWith10P ? "matched" : "pending",
          });

          if (partnerAlsoLikedWith10P) {
            const { data: matchRow } = await admin
              .from("matches")
              .insert({
                campus_slug: campusSlug,
                user1_id: user.id,
                user2_id: targetProfileId,
                message_count: 0,
              })
              .select("id")
              .maybeSingle();

            if (matchRow?.id) {
              matchId = matchRow.id;
            }
          }
        } catch {
          // 더미 시연 모드에서는 FK 제약과 무관하게 매칭 흐름 유지
        }
      }

      return NextResponse.json({
        ok: true,
        isDummy: true,
        deductedPoints: LIKE_COST_POINTS,
        remainingPoints,
        matched: partnerAlsoLikedWith10P,
        matchId: partnerAlsoLikedWith10P ? matchId : null,
        targetNickname: dummyTarget.nickname,
        chatRoomPath: partnerAlsoLikedWith10P
          ? `/${campusSlug}/chats/${encodeURIComponent(matchId)}?partner=${encodeURIComponent(dummyTarget.id)}`
          : null,
        message: partnerAlsoLikedWith10P
          ? `${dummyTarget.nickname}님도 10P 호감을 보내 서로 매칭되었어요!`
          : `${dummyTarget.nickname}님에게 10P 호감을 보냈어요! 상대방도 10P 호감을 보내면 매칭이 성사됩니다.`,
      });
    }

    // 3. 실제 사용자 대상: 양쪽 모두 10P 호감을 보내고 받았을 때만 매칭 성사
    if (!user) {
      return NextResponse.json(
        { error: "실제 학우에게 호감을 보내려면 로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // 상대방이 이미 나에게 10P 호감을 보냈는지 확인
    const { data: reciprocalLike } = await admin
      .from("likes")
      .select("id")
      .eq("campus_slug", campusSlug)
      .eq("sender_id", targetProfileId)
      .eq("receiver_id", user.id)
      .maybeSingle();

    const isMutualMatch = Boolean(reciprocalLike);

    // 내 10P 호감 기록
    const { data: existingMyLike } = await admin
      .from("likes")
      .select("id")
      .eq("campus_slug", campusSlug)
      .eq("sender_id", user.id)
      .eq("receiver_id", targetProfileId)
      .maybeSingle();

    if (existingMyLike) {
      await admin
        .from("likes")
        .update({ status: isMutualMatch ? "matched" : "pending" })
        .eq("id", existingMyLike.id);
    } else {
      await admin.from("likes").insert({
        campus_slug: campusSlug,
        sender_id: user.id,
        receiver_id: targetProfileId,
        status: isMutualMatch ? "matched" : "pending",
      });
    }

    if (isMutualMatch && reciprocalLike) {
      await admin
        .from("likes")
        .update({ status: "matched" })
        .eq("id", reciprocalLike.id);

      const { data: matchRow } = await admin
        .from("matches")
        .insert({
          campus_slug: campusSlug,
          user1_id: user.id,
          user2_id: targetProfileId,
          message_count: 0,
        })
        .select("id")
        .maybeSingle();

      const matchId = matchRow?.id ?? `match-${Date.now()}`;

      return NextResponse.json({
        ok: true,
        isDummy: false,
        deductedPoints: LIKE_COST_POINTS,
        remainingPoints,
        matched: true,
        matchId,
        chatRoomPath: `/${campusSlug}/chats/${encodeURIComponent(matchId)}`,
        message: "양쪽 모두 10P 호감을 주고받아 서로의 포스트잇이 이어졌어요!",
      });
    }

    return NextResponse.json({
      ok: true,
      isDummy: false,
      deductedPoints: LIKE_COST_POINTS,
      remainingPoints,
      matched: false,
      matchId: null,
      chatRoomPath: null,
      message:
        "10P 호감을 보냈어요! 상대방도 10P 호감을 보내면 매칭이 성사됩니다.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "호감 전송 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
