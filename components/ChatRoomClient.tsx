"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Lock, Send, Sparkles, Unlock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatShortCollegeName } from "@/lib/constants/onboarding";
import {
  loadChatMessages,
  markMatchAsRead,
  saveChatMessages,
} from "@/lib/chat-storage";
import type { DummyProfile } from "@/lib/data/inu-dummies";
import AiAssistantSheet from "@/components/AiAssistantSheet";

export interface ChatMessage {
  id: string;
  sender: "me" | "partner";
  content: string;
  createdAt: string;
}

interface ChatRoomClientProps {
  campusSlug: string;
  matchId: string;
  currentUserId: string | null;
  partner: Pick<
    DummyProfile,
    | "id"
    | "nickname"
    | "college"
    | "major"
    | "student_year"
    | "avatar_url"
    | "q1_answer"
    | "q2_answer"
    | "q3_answer"
    | "tags"
    | "one_line_bio"
  >;
  isDummy: boolean;
  initialMessages: ChatMessage[];
}

function getBlurStage(messageCount: number) {
  if (messageCount >= 8) {
    return {
      stage: 3,
      blurClass: "blur-none",
      percent: 100,
      label: "3단계 · 사진 공개 완료!",
      unlocked: true,
    };
  }
  if (messageCount >= 4) {
    return {
      stage: 2,
      blurClass: "blur-sm",
      percent: 65,
      label: `2단계 · 서서히 선명해지는 중 (${messageCount}/8)`,
      unlocked: false,
    };
  }
  return {
    stage: 1,
    blurClass: "blur-lg",
    percent: 30,
    label: `1단계 · 강한 블러 (${messageCount}/8)`,
    unlocked: false,
  };
}

function buildDummyReplies(partner: ChatRoomClientProps["partner"]): string[] {
  return [
    `반가워요! 포스트잇 보고 호감 보내주셔서 정말 기뻤어요 😊 혹시 오늘 수업은 다 끝나셨나요?`,
    `오 정말요?! 저도 ${partner.tags[0] || "#카페투어"} 진짜 좋아해요! ${partner.q2_answer}`,
    `말이 너무 잘 통하는 것 같아요 ㅎㅎ 주말에는 보통 "${partner.q1_answer}" 이런 시간을 제일 좋아하는데, 혹시 주말에 뭐 하세요?`,
    `대화가 즐거워서 시간 가는 줄 모르겠네요! 나중에 기회 되면 "${partner.q3_answer}" 꼭 같이 해보고 싶어요 ✨`,
    `드디어 서로 사진도 다 공개됐네요! 😍 이번 주에 송도에서 편하게 커피 한 잔 하면서 더 이야기 나눠볼까요?`,
    `좋아요! 편하신 요일이랑 시간 알려주시면 맞출게요 🙌`,
  ];
}

export default function ChatRoomClient({
  campusSlug,
  matchId,
  currentUserId,
  partner,
  isDummy,
  initialMessages,
}: ChatRoomClientProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showUnlockToast, setShowUnlockToast] = useState(false);
  const [showAiSheet, setShowAiSheet] = useState(false);

  const replyIndexRef = useRef(0);
  const hydratedRef = useRef(false);
  const mountedRef = useRef(true);
  const unlockedToastShownRef = useRef(initialMessages.length >= 8);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const blurInfo = getBlurStage(messages.length);

  // 마운트 상태 추적 (방을 먼저 나갔을 때 도착하는 답장을 안 읽음으로 기록하기 위함)
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 저장된 대화 내역 복원 및 즉시 읽음 처리
  useEffect(() => {
    const restore = async () => {
      await Promise.resolve();
      const saved = loadChatMessages(matchId);
      if (saved && saved.length > 0) {
        setMessages(saved);
        replyIndexRef.current = saved.filter(
          (m) => m.sender === "partner"
        ).length;
        if (saved.length >= 8) {
          unlockedToastShownRef.current = true;
        }
        markMatchAsRead(matchId);
      } else {
        saveChatMessages(matchId, partner.id, initialMessages, {
          unreadCount: 0,
        });
      }
      hydratedRef.current = true;
    };
    void restore();
  }, [matchId, partner.id, initialMessages]);

  // 메시지가 추가될 때마다 즉시 로컬 저장소 & 채팅 목록 동기화 (현재 보고 있으므로 읽음 0)
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveChatMessages(matchId, partner.id, messages, { unreadCount: 0 });
  }, [matchId, partner.id, messages]);

  // 스크롤 자동 하단 이동
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isTyping]);

  // 8개 이상 도달 시 "프로필 사진이 공개되었어요!" 토스트 표시
  useEffect(() => {
    if (messages.length >= 8 && !unlockedToastShownRef.current) {
      unlockedToastShownRef.current = true;
      setShowUnlockToast(true);
      const t = setTimeout(() => setShowUnlockToast(false), 3800);
      return () => clearTimeout(t);
    }
  }, [messages.length]);

  // (언마운트 후에도 1.5초 답장이 백그라운드로 도착해 안 읽음 배지를 띄울 수 있도록 타이머 유지)

  // Supabase Realtime 구독 (실제 매칭 채팅방 실시간 수신)
  useEffect(() => {
    if (isDummy) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`chat-room-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            sender_id: string;
            content: string;
            created_at: string;
          };

          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [
              ...prev,
              {
                id: row.id,
                sender: row.sender_id === currentUserId ? "me" : "partner",
                content: row.content,
                createdAt: row.created_at,
              },
            ];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isDummy, matchId, currentUserId]);

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const nowIso = new Date().toISOString();
    const myMsg: ChatMessage = {
      id: `local-${Date.now()}`,
      sender: "me",
      content: trimmed,
      createdAt: nowIso,
    };

    setMessages((prev) => {
      const next = [...prev, myMsg];
      saveChatMessages(matchId, partner.id, next, { unreadCount: 0 });
      return next;
    });

    // 실제 채팅방이면 Supabase messages 테이블에 저장
    if (!isDummy && currentUserId) {
      try {
        const supabase = createClient();
        await supabase.from("messages").insert({
          match_id: matchId,
          sender_id: currentUserId,
          content: trimmed,
        });
      } catch {
        // 네트워크 일시 오류 무시
      }
      return;
    }

    // 더미 학우 시연용 오토 리플라이: "입력 중..." 표시 후 1.5초 뒤 자연스러운 답장
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setIsTyping(true);

    const replies = buildDummyReplies(partner);
    const replyText = replies[replyIndexRef.current % replies.length];
    replyIndexRef.current += 1;

    typingTimerRef.current = setTimeout(() => {
      const replyMsg: ChatMessage = {
        id: `dummy-reply-${Date.now()}`,
        sender: "partner",
        content: replyText,
        createdAt: new Date().toISOString(),
      };

      if (mountedRef.current) {
        setIsTyping(false);
        setMessages((prev) => {
          const next: ChatMessage[] = [...prev, replyMsg];
          saveChatMessages(matchId, partner.id, next, { unreadCount: 0 });
          return next;
        });
      } else {
        // 사용자가 채팅방을 나간 뒤 도착한 답장 -> 안 읽은 채팅 +1 배지 표시!
        const currentSaved = loadChatMessages(matchId) ?? [];
        saveChatMessages(matchId, partner.id, [...currentSaved, replyMsg], {
          incrementUnread: 1,
        });
      }
    }, 1500);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput("");
    await sendMessageText(text);
  };

  return (
    <div className="flex h-[calc(100dvh-4.5rem)] flex-col bg-[#FAF8F5]">
      {/* 상단 채팅 헤더 + 블러 단계별 해제 & 친밀도 게이지 */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white px-4 pt-3 pb-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/${campusSlug}/chats`}
            aria-label="채팅 목록으로 돌아가기"
            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-600 hover:bg-stone-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          {/* 단계별 블러 해제 프로필 사진 */}
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#003876]/20 bg-stone-100 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={partner.avatar_url}
              alt={partner.nickname}
              className={`h-full w-full scale-105 object-cover transition-all duration-700 ${blurInfo.blurClass}`}
            />
            {!blurInfo.unlocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                <Lock className="h-3.5 w-3.5 text-white drop-shadow-xs" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-sm font-extrabold text-[#003876]">
                {partner.nickname}
              </h1>
              <span className="shrink-0 rounded-full bg-[#003876]/8 px-2 py-0.5 text-[10px] font-bold text-[#003876]">
                {formatShortCollegeName(partner.college)} · {partner.student_year}
              </span>
            </div>

            {/* 친밀도 게이지(블러 해제 진행도) 바 */}
            <div className="mt-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-stone-600">
                  {blurInfo.unlocked ? (
                    <Unlock className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-[#C9A227]" />
                  )}
                  {blurInfo.label}
                </span>
                <span className="text-[#003876]">{blurInfo.percent}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: blurInfo.unlocked ? "#10B981" : "#003876",
                  }}
                  initial={false}
                  animate={{ width: `${blurInfo.percent}%` }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 프로필 사진 완전 공개 토스트 알림 */}
      <AnimatePresence>
        {showUnlockToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="pointer-events-none fixed top-20 left-1/2 z-50 w-[90%] max-w-[360px] -translate-x-1/2"
          >
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#003876] px-4 py-3 text-xs font-bold text-white shadow-xl ring-2 ring-[#C9A227]">
              <Sparkles className="h-4 w-4 text-[#C9A227]" />
              <span>프로필 사진이 공개되었어요!</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 메시지 리스트 */}
      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <div className="mx-auto w-fit rounded-full bg-stone-200/70 px-3 py-1 text-[10px] font-semibold text-stone-600">
          서로의 포스트잇이 이어졌어요 · 대화를 나눌수록 사진이 선명해져요
        </div>

        {messages.map((msg) => {
          const isMe = msg.sender === "me";
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                  isMe
                    ? "rounded-br-xs bg-[#003876] text-white"
                    : "rounded-bl-xs border border-stone-200/80 bg-white text-stone-800"
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          );
        })}

        {/* 더미 학우 "입력 중..." 표시 */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-xs text-stone-500"
          >
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-xs border border-stone-200 bg-white px-3.5 py-2 shadow-2xs">
              <span className="text-[11px] font-semibold text-[#003876]">
                {partner.nickname}님이 입력 중...
              </span>
              <span className="inline-flex gap-0.5">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="h-1 w-1 rounded-full bg-[#C9A227]"
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: dot * 0.15,
                    }}
                  />
                ))}
              </span>
            </div>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* 하단 메시지 입력 폼 (왼쪽에 AI 데이트·멘트 도우미 트리거 버튼) */}
      <form
        onSubmit={handleSend}
        className="border-t border-stone-200 bg-white px-3 py-2.5"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAiSheet(true)}
            title="AI 데이트·멘트 도우미"
            aria-label="AI 데이트·멘트 도우미 열기"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A227]/50 bg-[#FFF3B0]/70 text-[#003876] shadow-2xs transition hover:bg-[#FFF3B0] active:scale-95"
          >
            <Sparkles className="h-4.5 w-4.5 text-[#003876]" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="설레는 첫 메시지를 보내보세요..."
            className="flex-1 rounded-full border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs outline-none focus:border-[#003876] focus:bg-white"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="메시지 전송"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003876] text-white shadow-sm transition hover:bg-[#002855] active:scale-95 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Gemini AI 데이트·멘트 도우미 바텀시트 */}
      <AiAssistantSheet
        open={showAiSheet}
        campusSlug={campusSlug}
        partner={partner}
        onClose={() => setShowAiSheet(false)}
        onSelectIcebreaker={(message) => setInput(message)}
        onShareCourse={(courseText) => {
          sendMessageText(courseText);
        }}
      />
    </div>
  );
}
