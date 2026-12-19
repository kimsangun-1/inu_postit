import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";

export interface IcebreakerItem {
  style: "부드러운 공감형" | "센스 유머형" | "취향 직진형";
  message: string;
  tip: string;
}

export interface DateCourseItem {
  title: string;
  duration: string;
  route: string;
  reason: string;
}

interface ProfileSummary {
  nickname: string;
  major: string;
  postitColor?: string;
  tags: string[];
  q1Answer?: string;
  q2Answer?: string;
  q3Answer?: string;
}

interface AiAssistantRequest {
  campusSlug?: string;
  myProfile?: ProfileSummary;
  partnerProfile: ProfileSummary;
}

const DEFAULT_SONGDO_SPOTS = [
  "송도 센트럴파크",
  "트리플스트리트",
  "커낼워크",
  "솔찬공원 케이슨24",
  "송도 한옥마을",
  "인천대 정문 카페거리",
];

function buildFallbackResponse(partner: ProfileSummary): {
  icebreakers: IcebreakerItem[];
  dateCourses: DateCourseItem[];
} {
  const tag = partner.tags[0] || "#카페투어";
  return {
    icebreakers: [
      {
        style: "부드러운 공감형",
        message: `${partner.nickname}님 안녕하세요! 포스트잇에 적어주신 ${tag} 취향이 저랑 딱 맞아서 반가웠어요 😊 요즘 제일 자주 가시는 곳 있으세요?`,
        tip: "상대의 취향 태그에 자연스럽게 공감하며 가벼운 질문으로 이어가요.",
      },
      {
        style: "센스 유머형",
        message: `인천대 캠퍼스 바람 뚫고 포스트잇이 딱 이어졌네요! 💨 혹시 오늘 공강 시간에 송도 커피 수혈 필요하지 않으세요?`,
        tip: "인천대 송도 캠퍼스 특유의 바람 밈으로 유쾌하게 어색함을 깨요.",
      },
      {
        style: "취향 직진형",
        message: `${partner.nickname}님 3문답 보고 바로 호감 눌렀어요! "${partner.q3Answer || "송도 센트럴파크 산책"}" 진짜 해보고 싶었는데, 이번 주에 같이 가실래요?`,
        tip: "상대의 3문답을 직접 언급해 진심과 관심을 확실히 전달해요.",
      },
    ],
    dateCourses: [
      {
        title: "송도 노을 감성 산책 & 카페 코스",
        duration: "약 2시간 30분",
        route: "인천대 정문 → 센트럴파크 산책 → 커낼워크 감성 카페",
        reason: `${partner.nickname}님의 ${tag} 취향과 여유로운 캠퍼스 데이트 분위기에 딱 맞는 동선이에요.`,
      },
      {
        title: "트리플스트리트 취향 저격 맛집·영화 코스",
        duration: "약 3시간",
        route: "인천대입구역 → 트리플스트리트 맛집 → 메가박스 또는 디저트 카페",
        reason: `어색함 없이 자연스럽게 대화를 이어가기 좋은 실내·외 복합 데이트 코스예요.`,
      },
    ],
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AiAssistantRequest;
    const { campusSlug = "inu", myProfile, partnerProfile } = body;

    if (!partnerProfile?.nickname) {
      return NextResponse.json(
        { error: "상대방 프로필 정보가 필요합니다." },
        { status: 400 }
      );
    }

    // campuses 테이블에서 nearby_spots 조회
    let nearbySpots = DEFAULT_SONGDO_SPOTS;
    try {
      const supabase = await createClient();
      const { data: campus } = await supabase
        .from("campuses")
        .select("nearby_spots")
        .eq("slug", campusSlug)
        .maybeSingle();

      if (Array.isArray(campus?.nearby_spots) && campus.nearby_spots.length > 0) {
        nearbySpots = campus.nearby_spots as string[];
      }
    } catch {
      // 기본 송도 명소 사용
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        source: "fallback",
        ...buildFallbackResponse(partnerProfile),
      });
    }

    const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
당신은 인천대학교(INU) 캠퍼스 포스트잇 소개팅 앱의 다정하고 센스 있는 AI 연애·데이트 도우미입니다.
아래 두 사람의 포스트잇 정보와 캠퍼스 인근 명소(nearby_spots)를 참고하여,
1) 어색함을 깨는 첫 멘트 추천 3종 (정확히 "부드러운 공감형", "센스 유머형", "취향 직진형" 각 1개씩)
2) INU·송도 맞춤 데이트 코스 추천 2종
을 한국어로 자연스럽고 대학생 감성에 맞게 작성해 주세요.

[내 프로필]
- 별명: ${myProfile?.nickname || "인천대 학우"}
- 학과: ${myProfile?.major || "인천대학교 재학생"}
- 포스트잇 컬러: ${myProfile?.postitColor || "yellow"}
- 취향 태그: ${(myProfile?.tags || ["#카페투어", "#산책"]).join(", ")}

[상대방 프로필]
- 별명: ${partnerProfile.nickname}
- 학과: ${partnerProfile.major}
- 포스트잇 컬러: ${partnerProfile.postitColor || "pink"}
- 취향 태그: ${partnerProfile.tags.join(", ")}
- Q1(주말 좋아하는 시간): ${partnerProfile.q1Answer || ""}
- Q2(요즘 빠진 취미/플리): ${partnerProfile.q2Answer || ""}
- Q3(송도/캠퍼스 데이트): ${partnerProfile.q3Answer || ""}

[캠퍼스 인근 명소 (nearby_spots)]
${nearbySpots.join(", ")}

반드시 아래 JSON 스키마로만 응답하세요:
{
  "icebreakers": [
    { "style": "부드러운 공감형", "message": "실제 보낼 1~2문장 멘트", "tip": "한 줄 팁" },
    { "style": "센스 유머형", "message": "실제 보낼 1~2문장 멘트", "tip": "한 줄 팁" },
    { "style": "취향 직진형", "message": "실제 보낼 1~2문장 멘트", "tip": "한 줄 팁" }
  ],
  "dateCourses": [
    {
      "title": "코스명",
      "duration": "예상 소요시간 (예: 약 2시간 30분)",
      "route": "동선 (예: 인천대 정문 → 센트럴파크 산책 → 커낼워크 카페)",
      "reason": "두 사람의 취향과 연결된 추천 이유 1~2문장"
    }
  ]
}
`.trim();

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.8,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json({
        ok: true,
        source: "fallback",
        ...buildFallbackResponse(partnerProfile),
      });
    }

    const parsed = JSON.parse(rawText) as {
      icebreakers?: IcebreakerItem[];
      dateCourses?: DateCourseItem[];
    };

    if (
      !Array.isArray(parsed.icebreakers) ||
      !Array.isArray(parsed.dateCourses)
    ) {
      return NextResponse.json({
        ok: true,
        source: "fallback",
        ...buildFallbackResponse(partnerProfile),
      });
    }

    return NextResponse.json({
      ok: true,
      source: "gemini",
      model: modelName,
      icebreakers: parsed.icebreakers.slice(0, 3),
      dateCourses: parsed.dateCourses.slice(0, 2),
    });
  } catch {
    // API 키 만료·할당량 초과 등 어떤 상황에서도 시연이 끊기지 않도록 안전 폴백
    return NextResponse.json({
      ok: true,
      source: "fallback",
      ...buildFallbackResponse({
        nickname: "학우",
        major: "인천대학교",
        tags: ["#카페투어", "#산책"],
      }),
    });
  }
}
