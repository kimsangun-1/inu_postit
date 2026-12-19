import { getCampusBySlug, INU_THEME } from "@/lib/campus";
import { createClient } from "@/lib/supabase/server";
import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";
import CampusComingSoon from "@/components/CampusComingSoon";
import CampusBoardClient from "@/components/CampusBoardClient";
import type { BoardPostit } from "@/components/PostitDetailModal";
import { getPostitColorByCollege } from "@/lib/constants/onboarding";

interface CampusPageProps {
  params: Promise<{ campus: string }>;
}

export default async function CampusBoardPage({ params }: CampusPageProps) {
  const { campus: slug } = await params;
  const campus = await getCampusBySlug(slug);

  // 존재하지 않거나 비활성화된 캠퍼스인 경우 오픈 준비 중 안내 화면 표시
  if (!campus || !campus.is_active) {
    return <CampusComingSoon requestedSlug={slug} />;
  }

  const isInu = campus.slug === "inu";
  const primaryColor = isInu
    ? INU_THEME.primary
    : campus.primary_color || INU_THEME.primary;
  const accentColor = isInu
    ? INU_THEME.accent
    : campus.accent_color || INU_THEME.accent;
  const headerTitle = isInu
    ? INU_THEME.title
    : `${campus.short_name || campus.name} 포스트잇 소개팅`;

  let initialPoints = 30;
  let dbPostits: BoardPostit[] = [];

  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: wallet } = await supabase
        .from("point_wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (typeof wallet?.balance === "number") {
        initialPoints = wallet.balance;
      }
    }

    const { data: profiles } = await supabase
      .from("profiles")
      .select(
        "id, nickname, gender, age, college, department, student_year, postit_color, vibe_tags, one_liner, qna_1, qna_2, qna_3, avatar_url, voice_url"
      )
      .eq("campus_slug", campus.slug)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(40);

    if (profiles && profiles.length > 0) {
      dbPostits = profiles.map((p) => {
        const collegeName = p.college || "경영대학";
        return {
          id: p.id,
          campus_slug: "inu",
          nickname: p.nickname || "인천대 학우",
          gender:
            p.gender === "female" ||
            p.gender === "F" ||
            p.gender === "여" ||
            p.gender === "여성"
              ? "female"
              : "male",
          age: Number(p.age) || 22,
          college: collegeName,
          major: p.department || "전공",
          student_year: p.student_year || "24학번",
          // 단과대학별 색상 자동 적용
          postit_color: getPostitColorByCollege(collegeName),
          tags: Array.isArray(p.vibe_tags) ? p.vibe_tags : [],
          one_line_bio: p.one_liner || "반가워요! 편하게 대화 나눠요.",
          q1_answer: p.qna_1 || "",
          q2_answer: p.qna_2 || "",
          q3_answer: p.qna_3 || "",
          avatar_url:
            p.avatar_url ||
            "https://api.dicebear.com/9.x/notionists/svg?seed=inuuser",
          voice_url: p.voice_url || "sample://default",
          voice_script: "10초 음성 자기소개를 들어보세요!",
          voice_tone_hz: 261.63,
          is_dummy: false,
        };
      });
    }
  } catch {
    // DB 조회 실패 시에도 내장 더미 16명으로 정상 렌더링
  }

  // 실제 DB 프로필 + 인천대 더미 16명 병합 (ID 중복 제거)
  const existingIds = new Set(dbPostits.map((item) => item.id));
  const mergedPostits: BoardPostit[] = isInu
    ? [
        ...dbPostits,
        ...INU_DUMMY_PROFILES.filter((d) => !existingIds.has(d.id)),
      ]
    : dbPostits;

  return (
    <CampusBoardClient
      campusSlug={campus.slug}
      headerTitle={headerTitle}
      primaryColor={primaryColor}
      accentColor={accentColor}
      initialPostits={mergedPostits}
      initialPoints={initialPoints}
      initialFreePicks={1}
    />
  );
}
