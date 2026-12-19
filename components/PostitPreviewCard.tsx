"use client";

import { Volume2, Lock } from "lucide-react";
import { POSTIT_COLORS, type PostitColorKey } from "@/lib/constants/onboarding";

interface PostitPreviewCardProps {
  nickname: string;
  gender: string;
  age: string;
  college: string;
  major: string;
  studentYear: string;
  color: PostitColorKey;
  tags: string[];
  oneLineBio: string;
  avatarPreviewUrl: string | null;
  hasVoice: boolean;
  voiceDuration: number | null;
  clearAvatar?: boolean;
}

export default function PostitPreviewCard({
  nickname,
  gender,
  age,
  college,
  major,
  studentYear,
  color,
  tags,
  oneLineBio,
  avatarPreviewUrl,
  hasVoice,
  voiceDuration,
  clearAvatar = false,
}: PostitPreviewCardProps) {
  const palette =
    POSTIT_COLORS.find((item) => item.key === color) ?? POSTIT_COLORS[0];

  const genderLabel =
    gender === "male" ? "남" : gender === "female" ? "여" : "";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold tracking-wide text-[#003876]">
          실시간 포스트잇 미리보기
        </span>
        <span className="text-[11px] text-stone-400">
          게시판에 이렇게 붙어요
        </span>
      </div>

      <div
        className="postit-shadow relative rounded-2xl border p-4 transition-colors duration-200"
        style={{
          backgroundColor: palette.bg,
          borderColor: palette.border,
        }}
      >
        {/* 상단 반투명 테이프 */}
        <div
          aria-hidden="true"
          className="mx-auto -mt-6 mb-2.5 h-3.5 w-14 rounded-xs bg-white/75 shadow-2xs"
        />

        {/* 상단: 분위기 라벨 + 음성 배지 */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
            style={{
              backgroundColor: palette.badgeBg,
              color: palette.text,
            }}
          >
            {palette.mood}
          </span>

          {hasVoice ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#003876] px-2.5 py-0.5 text-[10px] font-semibold text-white">
              <Volume2 className="h-3 w-3 text-[#C9A227]" />
              음성 {voiceDuration ? `${voiceDuration}초` : "10초"}
            </span>
          ) : (
            <span className="text-[10px] font-medium text-stone-500/70">
              음성 미등록
            </span>
          )}
        </div>

        {/* 중단: 아바타 + 기본 정보 */}
        <div className="mt-3 flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white/80 bg-white/60 shadow-2xs">
            {avatarPreviewUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarPreviewUrl}
                  alt="프로필 미리보기"
                  className={`h-full w-full object-cover ${
                    clearAvatar ? "" : "scale-110 blur-[5px]"
                  }`}
                />
                {!clearAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                    <Lock className="h-3.5 w-3.5 text-white drop-shadow-xs" />
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-bold text-stone-400">
                INU
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-stone-900">
                {nickname.trim() || "닉네임을 입력해 주세요"}
              </p>
              {(genderLabel || age) && (
                <span className="shrink-0 text-xs font-medium text-stone-600">
                  {[genderLabel, age ? `${age}세` : ""].filter(Boolean).join(" · ")}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] font-medium text-stone-600">
              {[college, major, studentYear].filter(Boolean).join(" · ") ||
                "단과대학 · 학과 · 학번"}
            </p>
          </div>
        </div>

        {/* 한 줄 소개 */}
        <p className="mt-3 min-h-[2.25rem] text-[13px] font-semibold leading-snug text-stone-800">
          “{oneLineBio.trim() || "나를 표현하는 설레는 한 줄 소개를 적어보세요!"}”
        </p>

        {/* 태그 목록 */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {tags.length > 0 ? (
            tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-stone-700"
              >
                {tag}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-stone-500/70">
              #취향태그를 선택해 보세요 (최대 3개)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
