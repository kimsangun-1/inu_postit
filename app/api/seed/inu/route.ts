import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";

/**
 * 인천대(inu) 캠퍼스 및 가상 학우 16명 안전 시드 API
 * 중복 실행해도 안전(idempotent)하게 동작합니다.
 */
export async function POST() {
  try {
    const admin = createAdminClient();

    // 1. 인천대 캠퍼스(inu) 레코드 확인/생성
    const { data: existingCampus } = await admin
      .from("campuses")
      .select("id")
      .eq("slug", "inu")
      .maybeSingle();

    let campusId = existingCampus?.id ?? null;

    if (!campusId) {
      const { data: createdCampus } = await admin
        .from("campuses")
        .insert({
          slug: "inu",
          name: "인천대학교",
          short_name: "INU",
          primary_color: "#003876",
          accent_color: "#C9A227",
          is_active: true,
        })
        .select("id")
        .maybeSingle();

      campusId = createdCampus?.id ?? null;
    }

    // 2. 더미 학우 16명 profiles 테이블 upsert 시도
    const rows = INU_DUMMY_PROFILES.map((d) => ({
      id: d.id,
      campus_id: campusId,
      nickname: d.nickname,
      gender: d.gender,
      age: d.age,
      college: d.college,
      major: d.major,
      student_year: d.student_year,
      postit_color: d.postit_color,
      tags: d.tags,
      one_line_bio: d.one_line_bio,
      q1_answer: d.q1_answer,
      q2_answer: d.q2_answer,
      q3_answer: d.q3_answer,
      avatar_url: d.avatar_url,
      voice_url: d.voice_url,
    }));

    const { error: upsertError } = await admin
      .from("profiles")
      .upsert(rows, { onConflict: "id" });

    if (upsertError) {
      // profiles.id가 auth.users FK로 묶여있는 경우에도 시연용 내장 더미로 정상 동작하도록 안내
      return NextResponse.json({
        ok: true,
        mode: "fallback_memory",
        seededCount: INU_DUMMY_PROFILES.length,
        campusId,
        note: `DB upsert 생략 (${upsertError.message}). 내장 더미 16명이 자동 연동됩니다.`,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "database",
      seededCount: INU_DUMMY_PROFILES.length,
      campusId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "시드 실행 중 오류가 발생했습니다.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    count: INU_DUMMY_PROFILES.length,
    guaranteedMatches: INU_DUMMY_PROFILES.filter((d) => d.guaranteed_match).map(
      (d) => ({ id: d.id, nickname: d.nickname, college: d.college })
    ),
    profiles: INU_DUMMY_PROFILES,
  });
}
