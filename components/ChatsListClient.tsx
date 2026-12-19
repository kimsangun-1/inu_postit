"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, MessageCircleHeart, Sparkles, Unlock } from "lucide-react";
import {
  INU_DUMMY_PROFILES,
  type DummyProfile,
} from "@/lib/data/inu-dummies";
import {
  formatShortCollegeName,
  POSTIT_COLORS,
} from "@/lib/constants/onboarding";
import {
  CHAT_UPDATED_EVENT,
  getRoomUnreadCount,
  loadChatMessages,
  loadMatchRooms,
} from "@/lib/chat-storage";

interface ChatsListClientProps {
  campus: string;
}

interface ChatListItem {
  matchId: string;
  partner: DummyProfile;
  lastMessage: string;
  messageCount: number;
  unreadCount: number;
  timeLabel: string;
  updatedAtMs: number;
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "방금 전";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  return new Date(iso).toLocaleDateString("ko-KR");
}

function getIntimacyInfo(messageCount: number) {
  if (messageCount >= 8) {
    return { percent: 100, blurClass: "blur-none", unlocked: true };
  }
  if (messageCount >= 4) {
    return { percent: 65, blurClass: "blur-xs", unlocked: false };
  }
  return { percent: 30, blurClass: "blur-md", unlocked: false };
}

function buildDefaultMatches(): ChatListItem[] {
  return INU_DUMMY_PROFILES.filter((d) => d.guaranteed_match).map(
    (partner, idx) => ({
      matchId: `demo-match-${partner.id.slice(-4)}`,
      partner,
      lastMessage:
        idx === 0
          ? "안녕하세요! 포스트잇 보고 반가워서 먼저 인사드려요 😊"
          : idx === 1
            ? "서로의 포스트잇이 이어졌어요! 편하게 말 걸어주세요 ✨"
            : "송도 카페 이야기 같이 나눠요! 먼저 인사해 볼까요?",
      messageCount: 1,
      unreadCount: 1,
      timeLabel: idx === 0 ? "방금 전" : `${(idx + 1) * 5}분 전`,
      updatedAtMs: Date.now() - idx * 300_000,
    })
  );
}

export default function ChatsListClient({ campus }: ChatsListClientProps) {
  const [items, setItems] = useState<ChatListItem[]>(() =>
    buildDefaultMatches()
  );

  useEffect(() => {
    const syncRooms = async () => {
      await Promise.resolve();
      const defaults = buildDefaultMatches();
      const storedRooms = loadMatchRooms();

      const roomMap = new Map<string, ChatListItem>();

      // 기본 시연 매칭 3개 먼저 채우기 (저장된 메시지가 있으면 최신 내용으로 덮어씀)
      for (const base of defaults) {
        const savedMsgs = loadChatMessages(base.matchId);
        const unreadCount = getRoomUnreadCount(base.matchId);
        if (savedMsgs && savedMsgs.length > 0) {
          const last = savedMsgs[savedMsgs.length - 1];
          roomMap.set(base.matchId, {
            ...base,
            lastMessage: last.content,
            messageCount: savedMsgs.length,
            unreadCount,
            timeLabel: formatRelativeTime(last.createdAt),
            updatedAtMs: Date.parse(last.createdAt) || Date.now(),
          });
        } else {
          roomMap.set(base.matchId, { ...base, unreadCount });
        }
      }

      // 새로 매칭되거나 대화한 모든 채팅방 병합
      for (const stored of storedRooms) {
        const partner =
          INU_DUMMY_PROFILES.find((d) => d.id === stored.partnerId) ??
          INU_DUMMY_PROFILES.find((d) =>
            stored.matchId.endsWith(d.id.slice(-4))
          );
        if (!partner) continue;

        const savedMsgs = loadChatMessages(stored.matchId);
        const lastMsg =
          savedMsgs && savedMsgs.length > 0
            ? savedMsgs[savedMsgs.length - 1]
            : null;
        const updatedAt = lastMsg?.createdAt ?? stored.updatedAt;

        roomMap.set(stored.matchId, {
          matchId: stored.matchId,
          partner,
          lastMessage: lastMsg?.content ?? stored.lastMessage,
          messageCount: savedMsgs?.length ?? stored.messageCount,
          unreadCount: stored.unreadCount,
          timeLabel: formatRelativeTime(updatedAt),
          updatedAtMs: Date.parse(updatedAt) || Date.now(),
        });
      }

      const sorted = Array.from(roomMap.values()).sort(
        (a, b) => b.updatedAtMs - a.updatedAtMs
      );
      setItems(sorted);
    };

    void syncRooms();

    const handleUpdate = () => {
      void syncRooms();
    };
    window.addEventListener(CHAT_UPDATED_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(CHAT_UPDATED_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col bg-[#FAF8F5]">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-[#003876] px-5 py-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C9A227] uppercase">
              {campus.toUpperCase()} CHATS
            </p>
            <h1 className="text-lg font-bold tracking-tight">매칭 채팅 목록</h1>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#FFF3B0]">
            <MessageCircleHeart className="h-3.5 w-3.5 text-[#C9A227]" />
            {items.length}개의 대화
          </span>
        </div>
      </header>

      {/* 안내 배너 */}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 rounded-2xl border border-[#003876]/15 bg-white px-3.5 py-2.5 text-xs text-stone-600 shadow-2xs">
          <Sparkles className="h-4 w-4 shrink-0 text-[#C9A227]" />
          <span>
            대화를 <strong>8번 이상</strong> 주고받으면 상대방의 프로필 사진
            블러가 완전히 해제돼요!
          </span>
        </div>
      </div>

      {/* 매칭 리스트 */}
      <div className="flex-1 space-y-2.5 px-4 py-4">
        {items.map((item) => {
          const palette =
            POSTIT_COLORS.find((c) => c.key === item.partner.postit_color) ??
            POSTIT_COLORS[0];
          const intimacy = getIntimacyInfo(item.messageCount);

          return (
            <Link
              key={item.matchId}
              href={`/${campus}/chats/${encodeURIComponent(item.matchId)}?partner=${encodeURIComponent(item.partner.id)}`}
              className="flex items-center gap-3.5 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-2xs transition hover:border-[#003876]/30 active:scale-[0.99]"
            >
              {/* 단계별 블러 아바타 */}
              <div className="relative h-13 w-13 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.partner.avatar_url}
                  alt={item.partner.nickname}
                  className={`h-full w-full scale-110 object-cover transition-all ${intimacy.blurClass}`}
                />
                {!intimacy.unlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                    <Lock className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
              </div>

              {/* 텍스트 정보 */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border"
                      style={{
                        backgroundColor: palette.bg,
                        borderColor: palette.border,
                      }}
                    />
                    <h2 className="truncate text-sm font-bold text-stone-900">
                      {item.partner.nickname}
                    </h2>
                    <span className="shrink-0 text-[11px] font-medium text-stone-400">
                      {formatShortCollegeName(item.partner.college)}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-stone-400">
                    {item.timeLabel}
                  </span>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-stone-600">
                    {item.lastMessage}
                  </p>
                  {item.unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                      {item.unreadCount > 99 ? "99+" : item.unreadCount}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${intimacy.percent}%`,
                        backgroundColor: intimacy.unlocked
                          ? "#10B981"
                          : "#003876",
                      }}
                    />
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                      intimacy.unlocked ? "text-emerald-600" : "text-[#003876]"
                    }`}
                  >
                    {intimacy.unlocked && <Unlock className="h-2.5 w-2.5" />}
                    친밀도 {intimacy.percent}% ({item.messageCount}개)
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
