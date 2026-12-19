import { createClient } from "@/lib/supabase/server";
import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";
import ChatRoomClient, { type ChatMessage } from "@/components/ChatRoomClient";

interface ChatRoomPageProps {
  params: Promise<{ campus: string; matchId: string }>;
  searchParams: Promise<{ partner?: string }>;
}

export default async function ChatRoomPage({
  params,
  searchParams,
}: ChatRoomPageProps) {
  const { campus, matchId } = await params;
  const { partner: partnerParam } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 더미 파트너 매칭 조회 (query param 또는 matchId suffix 기반)
  const dummyPartner =
    INU_DUMMY_PROFILES.find((d) => d.id === partnerParam) ??
    INU_DUMMY_PROFILES.find((d) => matchId.endsWith(d.id.slice(-4))) ??
    INU_DUMMY_PROFILES[0];

  const isDummy = matchId.startsWith("demo-match-") || Boolean(partnerParam);

  let initialMessages: ChatMessage[] = [];

  if (!isDummy && user) {
    try {
      const { data: rows } = await supabase
        .from("messages")
        .select("id, sender_id, content, created_at")
        .eq("match_id", matchId)
        .order("created_at", { ascending: true });

      if (rows && rows.length > 0) {
        initialMessages = rows.map((r) => ({
          id: r.id,
          sender: r.sender_id === user.id ? "me" : "partner",
          content: r.content,
          createdAt: r.created_at,
        }));
      }
    } catch {
      // 초기 메시지 조회 실패 시 빈 목록으로 시작
    }
  } else {
    initialMessages = [
      {
        id: `welcome-${matchId}`,
        sender: "partner",
        content: `안녕하세요! ${dummyPartner.college} ${dummyPartner.nickname}입니다 😊 포스트잇 이어져서 반가워요!`,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  return (
    <ChatRoomClient
      campusSlug={campus}
      matchId={matchId}
      currentUserId={user?.id ?? null}
      partner={dummyPartner}
      isDummy={isDummy}
      initialMessages={initialMessages}
    />
  );
}
