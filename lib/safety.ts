"use client";

const BLOCKED_KEY = "inu_postit_blocked_ids";
const REPORTED_KEY = "inu_postit_reported_ids";

function readIds(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // localStorage 접근 불가 환경 무시
  }
}

export function getBlockedIds(): string[] {
  return readIds(BLOCKED_KEY);
}

export function addBlockedId(id: string): string[] {
  const next = Array.from(new Set([...readIds(BLOCKED_KEY), id]));
  writeIds(BLOCKED_KEY, next);
  return next;
}

export function removeBlockedId(id: string): string[] {
  const next = readIds(BLOCKED_KEY).filter((item) => item !== id);
  writeIds(BLOCKED_KEY, next);
  return next;
}

export function getReportedIds(): string[] {
  return readIds(REPORTED_KEY);
}

export function addReportedId(id: string): string[] {
  const next = Array.from(new Set([...readIds(REPORTED_KEY), id]));
  writeIds(REPORTED_KEY, next);
  return next;
}

export function getHiddenProfileIds(): string[] {
  return Array.from(new Set([...getBlockedIds(), ...getReportedIds()]));
}
