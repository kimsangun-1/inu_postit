"use client";

import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";

export interface StoredChatMessage {
  id: string;
  sender: "me" | "partner";
  content: string;
  createdAt: string;
}

export interface StoredMatchRoom {
  matchId: string;
  partnerId: string;
  lastMessage: string;
  messageCount: number;
  unreadCount: number;
  updatedAt: string;
}

const MATCHES_KEY = "inu_postit_matches_v1";
const MESSAGES_PREFIX = "inu_postit_messages_v1_";
const READ_ROOMS_KEY = "inu_postit_read_rooms_v1";
export const CHAT_UPDATED_EVENT = "inu-chat-updated";

function notifyChatUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CHAT_UPDATED_EVENT));
}

function loadReadRoomIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(READ_ROOMS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function addReadRoomId(matchId: string) {
  if (typeof window === "undefined") return;
  try {
    const set = loadReadRoomIds();
    set.add(matchId);
    window.localStorage.setItem(READ_ROOMS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // 무시
  }
}

export function getDefaultDemoMatchIds(): string[] {
  return INU_DUMMY_PROFILES.filter((d) => d.guaranteed_match).map(
    (p) => `demo-match-${p.id.slice(-4)}`
  );
}

export function loadChatMessages(matchId: string): StoredChatMessage[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${MESSAGES_PREFIX}${matchId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as StoredChatMessage[])
      : null;
  } catch {
    return null;
  }
}

export function loadMatchRooms(): StoredMatchRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MATCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      unreadCount: typeof item.unreadCount === "number" ? item.unreadCount : 0,
    })) as StoredMatchRoom[];
  } catch {
    return [];
  }
}

export function upsertMatchRoom(room: StoredMatchRoom) {
  if (typeof window === "undefined") return;
  try {
    const current = loadMatchRooms();
    const filtered = current.filter((item) => item.matchId !== room.matchId);
    const next = [room, ...filtered];
    window.localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
    notifyChatUpdated();
  } catch {
    // localStorage 접근 불가 환경 무시
  }
}

export function saveChatMessages(
  matchId: string,
  partnerId: string,
  messages: StoredChatMessage[],
  options?: { unreadCount?: number; incrementUnread?: number }
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${MESSAGES_PREFIX}${matchId}`,
      JSON.stringify(messages)
    );

    const existing = loadMatchRooms().find((r) => r.matchId === matchId);
    let nextUnread = existing?.unreadCount ?? 0;

    if (typeof options?.unreadCount === "number") {
      nextUnread = Math.max(0, options.unreadCount);
    } else if (typeof options?.incrementUnread === "number") {
      nextUnread = Math.max(0, nextUnread + options.incrementUnread);
    }

    if (nextUnread === 0) {
      addReadRoomId(matchId);
    }

    const lastMsg = messages[messages.length - 1];
    upsertMatchRoom({
      matchId,
      partnerId,
      lastMessage: lastMsg?.content ?? "서로의 포스트잇이 이어졌어요!",
      messageCount: messages.length,
      unreadCount: nextUnread,
      updatedAt: lastMsg?.createdAt ?? new Date().toISOString(),
    });
  } catch {
    // localStorage 접근 불가 환경 무시
  }
}

export function markMatchAsRead(matchId: string) {
  if (typeof window === "undefined") return;
  try {
    addReadRoomId(matchId);
    const rooms = loadMatchRooms();
    let changed = false;
    const next = rooms.map((r) => {
      if (r.matchId === matchId && r.unreadCount > 0) {
        changed = true;
        return { ...r, unreadCount: 0 };
      }
      return r;
    });
    if (changed) {
      window.localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
    }
    notifyChatUpdated();
  } catch {
    // 무시
  }
}

export function getRoomUnreadCount(matchId: string): number {
  if (typeof window === "undefined") return 0;
  const stored = loadMatchRooms().find((r) => r.matchId === matchId);
  if (stored) {
    return stored.unreadCount;
  }
  const readIds = loadReadRoomIds();
  if (readIds.has(matchId)) return 0;
  // 아직 한 번도 열지 않은 기본 시연 매칭 방은 첫 인사말 1개 안 읽음 표시
  return getDefaultDemoMatchIds().includes(matchId) ? 1 : 0;
}

export function getTotalUnreadCount(): number {
  if (typeof window === "undefined") return 0;
  const storedRooms = loadMatchRooms();
  const seenIds = new Set<string>();
  let total = 0;

  for (const room of storedRooms) {
    seenIds.add(room.matchId);
    total += Math.max(0, room.unreadCount);
  }

  const readIds = loadReadRoomIds();
  for (const defaultId of getDefaultDemoMatchIds()) {
    if (!seenIds.has(defaultId) && !readIds.has(defaultId)) {
      total += 1;
    }
  }

  return total;
}
