import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPostitColorByCollege } from "@/lib/constants/onboarding";

interface OnboardingPayload {
  campusSlug: string;
  nickname: string;
  gender: string;
  age: number;
  college: string;
  major: string;
  studentYear: string;
  postitColor: string;
  tags: string[];
  oneLineBio: string;
  q1Answer: string;
  q2Answer: string;
  q3Answer: string;
  avatarUrl: string;
  voiceUrl: string;
  voiceDuration?: number | null;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "로그인이 필요합니다. 로그인 후 다시 시도해 주세요." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as OnboardingPayload;

    if (
      !body.nickname?.trim() ||
      !body.gender ||
      !body.age ||
      !body.college ||
      !body.major?.trim() ||
      !body.oneLineBio?.trim()
    ) {
      return NextResponse.json(
        { error: "필수 입력 항목을 모두 작성해 주세요." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const email = user.email ?? "";
    const isSchoolVerified = email.toLowerCase().endsWith("@inu.ac.kr");

    const isFemale =
      body.gender === "female" ||
      body.gender === "F" ||
      body.gender === "여" ||
      body.gender === "여성";
    const genderCandidates = isFemale
      ? ["F", "여", "여성", "female"]
      : ["M", "남", "남성", "male"];

    const basePayload = {
      id: user.id,
      campus_slug: body.campusSlug || "inu",
      nickname: body.nickname.trim(),
      age: Number(body.age),
      college: body.college,
      department: body.major.trim(),
      student_year: body.studentYear || "24학번",
      is_school_verified: isSchoolVerified,
      school_email: email || null,
      postit_color: getPostitColorByCollege(body.college),
      vibe_tags: Array.isArray(body.tags) ? body.tags.slice(0, 3) : [],
      one_liner: body.oneLineBio.trim().slice(0, 35),
      qna_1: body.q1Answer?.trim() || "",
      qna_2: body.q2Answer?.trim() || "",
      qna_3: body.q3Answer?.trim() || "",
      avatar_url: body.avatarUrl || null,
      voice_url: body.voiceUrl || null,
      voice_duration: body.voiceDuration ?? null,
      is_dummy: false,
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    let profileError: { message: string } | null = null;
    for (const genderValue of genderCandidates) {
      const { error } = await admin
        .from("profiles")
        .upsert({ ...basePayload, gender: genderValue }, { onConflict: "id" });

      if (!error) {
        profileError = null;
        break;
      }

      if (error.message.includes("profiles_gender_check")) {
        profileError = error;
        continue;
      }

      profileError = error;
      break;
    }

    if (profileError) {
      return NextResponse.json(
        { error: `프로필 저장 실패: ${profileError.message}` },
        { status: 500 }
      );
    }

    // 가입 환영 유니 포인트 30P 지급 (지갑이 없는 최초 가입 시 1회)
    let welcomePointsGranted = false;
    const { data: existingWallet } = await admin
      .from("point_wallets")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingWallet) {
      const { error: walletError } = await admin.from("point_wallets").insert({
        user_id: user.id,
        balance: 30,
      });

      if (!walletError) {
        await admin.from("point_transactions").insert({
          user_id: user.id,
          amount: 30,
          tx_type: "welcome_bonus",
          description: "INU 포스트잇 소개팅 가입 환영 유니 포인트",
        });
        welcomePointsGranted = true;
      }
    }

    return NextResponse.json({
      ok: true,
      welcomePointsGranted,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
