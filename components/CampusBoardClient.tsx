"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Coins,
  Heart,
  Shuffle,
  Sparkles,
  Ticket,
  Volume2,
} from "lucide-react";
import {
  formatShortCollegeName,
  POSTIT_COLORS,
  type PostitColorKey,
} from "@/lib/constants/onboarding";
import PostitDetailModal, {
  type BoardPostit,
} from "@/components/PostitDetailModal";
import MatchCelebrationModal, {
  type MatchCelebrationData,
} from "@/components/MatchCelebrationModal";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import {
  addBlockedId,
  addReportedId,
  getHiddenProfileIds,
} from "@/lib/safety";

interface CampusBoardClientProps {
  campusSlug: string;
  headerTitle: string;
  primaryColor: string;
  accentColor: string;
  initialPostits: BoardPostit[];
  initialPoints?: number;
  initialFreePicks?: number;
}

const MOOD_FILTERS: Array<{
  key: "all" | PostitColorKey;
  label: string;
  heartColor?: string;
}> = [
  { key: "all", label: "전체" },
  { key: "yellow", label: "경영·글정·예체", heartColor: "#EAB308" },
  { key: "pink", label: "인문·사범·융합", heartColor: "#F472B6" },
  { key: "mint", label: "자연·생명·도시", heartColor: "#10B981" },
  { key: "lavender", label: "사회·법학", heartColor: "#8B5CF6" },
  { key: "sky", label: "공과·정보", heartColor: "#38BDF8" },
];

const GENDER_FILTERS: Array<{
  key: "all" | "female" | "male";
  label: string;
}> = [
  { key: "all", label: "전체" },
  { key: "female", label: "여학우" },
  { key: "male", label: "남학우" },
];

// 결정적 기울기 (-2deg ~ +2deg)
const TILT_ANGLES = [-1.8, 1.4, -1.1, 1.9, -1.5, 0.9, 1.7, -0.8];

export default function CampusBoardClient({
  campusSlug,
  headerTitle,
  primaryColor,
  accentColor,
  initialPostits,
  initialPoints = 30,
  initialFreePicks = 1,
}: CampusBoardClientProps) {
  const [moodFilter, setMoodFilter] = useState<"all" | PostitColorKey>("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "female" | "male">(
    "all"
  );
  const [points, setPoints] = useState(initialPoints);
  const [freePicks, setFreePicks] = useState(initialFreePicks);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [selectedPostit, setSelectedPostit] = useState<BoardPostit | null>(null);
  const [celebrationMatch, setCelebrationMatch] =
    useState<MatchCelebrationData | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const filterScrollRef = useRef<HTMLDivElement | null>(null);

  const scrollFilters = (direction: "left" | "right") => {
    if (!filterScrollRef.current) return;
    filterScrollRef.current.scrollBy({
      left: direction === "left" ? -160 : 160,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const syncState = async () => {
      await Promise.resolve();
      setBlockedIds(getHiddenProfileIds());
      try {
        const res = await fetch("/api/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data.authenticated && typeof data.wallet?.balance === "number") {
          setPoints(data.wallet.balance);
        }
      } catch {
        // 초기값 유지
      }
    };
    void syncState();
  }, []);

  const filteredPostits = useMemo(() => {
    return initialPostits.filter((item) => {
      if (blockedIds.includes(item.id)) {
        return false;
      }
      if (moodFilter !== "all" && item.postit_color !== moodFilter) {
        return false;
      }
      if (genderFilter !== "all" && item.gender !== genderFilter) {
        return false;
      }
      return true;
    });
  }, [initialPostits, blockedIds, moodFilter, genderFilter]);

  const handleRandomPick = () => {
    const pool = filteredPostits.length > 0 ? filteredPostits : initialPostits;
    if (pool.length === 0 || isShuffling) return;

    setIsShuffling(true);

    // 셔플 연출 후 추천 포스트잇 1장 줌인 & 떼어내기
    setTimeout(() => {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (freePicks > 0) {
        setFreePicks((prev) => Math.max(0, prev - 1));
      } else if (points >= 5) {
        setPoints((prev) => prev - 5);
      }
      setIsShuffling(false);
      setSelectedPostit(picked);
    }, 1050);
  };

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col">
      {/* 상단 INU 캠퍼스 헤더 + 포인트 & 무료 뽑기권 상태 바 */}
      <header
        className="sticky top-0 z-30 border-b border-white/10 px-4 py-3 text-white shadow-sm"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C9A227]/85 bg-white shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mascot-postit.jpg"
                alt="포스트잇을 든 인천대 횃불이"
                className="h-full w-full scale-125 object-cover"
              />
            </div>
            <div>
              <p
                className="text-[10px] font-bold tracking-widest uppercase"
                style={{ color: accentColor }}
              >
                {campusSlug.toUpperCase()} BOARD
              </p>
              <h1 className="text-[16px] font-bold leading-tight tracking-tight text-white">
                {headerTitle}
              </h1>
            </div>
          </div>

          {/* 보유 유니 포인트(P) & 구글 로그인 버튼 */}
          <div className="flex items-center gap-1.5">
            <span
              title="유니 포인트"
              className="inline-flex items-center gap-1 rounded-full bg-white/14 px-2 py-1 text-[11px] font-bold text-[#FFF9E6] backdrop-blur-xs"
            >
              <Coins className="h-3 w-3 text-[#C9A227]" />
              유니 {points}P
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A227]/50 bg-[#C9A227]/20 px-2 py-1 text-[10px] font-bold text-[#FFF9E6]">
              <Ticket className="h-3 w-3 text-[#C9A227]" />
              {freePicks > 0 ? `무료 ${freePicks}` : "완료"}
            </span>
            <GoogleLoginButton nextPath={`/${campusSlug}`} compact />
          </div>
        </div>
      </header>

      {/* 상단 필터 바 (단과대별 색상 칩 가로 스크롤 + 성별 필터) */}
      <div className="sticky top-[73px] z-20 border-b border-stone-200/80 bg-[#FAF8F5]/95 px-3 py-2.5 backdrop-blur-md">
        {/* 색상(단과대) 필터 칩 — 좌/우 버튼 + 마우스 휠 가로 스크롤 지원 */}
        <div className="relative flex items-center gap-1 pb-2">
          <button
            type="button"
            onClick={() => scrollFilters("left")}
            aria-label="필터 왼쪽으로 스크롤"
            className="flex h-7 w-6 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 shadow-2xs transition hover:bg-stone-100 hover:text-[#003876]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div
            ref={filterScrollRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth pb-0.5"
          >
            {MOOD_FILTERS.map((chip) => {
              const active = moodFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setMoodFilter(chip.key)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-[#003876] text-white shadow-2xs"
                      : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {chip.heartColor && (
                    <Heart
                      className="h-3.5 w-3.5 shrink-0"
                      style={{
                        color: chip.heartColor,
                        fill: chip.heartColor,
                      }}
                    />
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollFilters("right")}
            aria-label="필터 오른쪽으로 스크롤"
            className="flex h-7 w-6 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 shadow-2xs transition hover:bg-stone-100 hover:text-[#003876]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 성별 필터 & 현재 포스트잇 수 */}
        <div className="flex items-center justify-between px-1 pt-0.5">
          <div className="inline-flex rounded-xl bg-stone-200/60 p-0.5">
            {GENDER_FILTERS.map((g) => {
              const active = genderFilter === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGenderFilter(g.key)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? "bg-white text-[#003876] shadow-2xs"
                      : "text-stone-500 hover:text-stone-700"
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] font-semibold text-stone-500">
            붙어있는 포스트잇{" "}
            <strong className="text-[#003876]">{filteredPostits.length}</strong>
            장
          </span>
        </div>
      </div>

      {/* 코르크/패브릭 캠퍼스 게시판 영역 */}
      <div
        className="relative flex-1 px-4 pt-5 pb-24"
        style={{
          backgroundColor: "#EFE6D8",
          backgroundImage:
            "radial-gradient(rgba(120, 92, 62, 0.14) 1px, transparent 1px), radial-gradient(rgba(120, 92, 62, 0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          backgroundPosition: "0 0, 9px 9px",
        }}
      >
        {filteredPostits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-400/50 bg-[#FAF8F5]/80 px-5 py-12 text-center">
            <p className="text-sm font-bold text-stone-700">
              조건에 맞는 포스트잇이 없어요
            </p>
            <p className="mt-1 text-xs text-stone-500">
              다른 분위기나 성별 필터를 선택해 보세요!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            {filteredPostits.map((postit, index) => {
              const palette =
                POSTIT_COLORS.find((c) => c.key === postit.postit_color) ??
                POSTIT_COLORS[0];
              const tilt = TILT_ANGLES[index % TILT_ANGLES.length];
              const usePushpin = index % 3 === 1;

              return (
                <motion.button
                  key={postit.id}
                  type="button"
                  onClick={() => setSelectedPostit(postit)}
                  initial={{ opacity: 0, y: 12, rotate: tilt }}
                  animate={{ opacity: 1, y: 0, rotate: tilt }}
                  whileHover={{
                    scale: 1.03,
                    rotate: 0,
                    y: -4,
                    transition: { type: "spring", stiffness: 360, damping: 20 },
                  }}
                  whileTap={{
                    scale: 0.96,
                    rotate: tilt > 0 ? 4 : -4,
                    y: -8,
                  }}
                  className="postit-shadow group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-shadow hover:shadow-lg"
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    minHeight: "198px",
                  }}
                >
                  {/* 상단 마스킹 테이프 또는 압정 디테일 */}
                  {usePushpin ? (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-[#003876] shadow-md ring-2 ring-white/80"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C9A227]" />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 -rotate-1 rounded-xs bg-white/70 shadow-2xs"
                    />
                  )}

                  {/* 카드 상단: INU 재학생 인증 배지 + 단과대 태그 + 10초 음성 아이콘 */}
                  <div className="flex items-center justify-between gap-1 pt-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#003876] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        <BadgeCheck className="h-2.5 w-2.5 text-[#C9A227]" />
                        INU
                      </span>
                      <span className="truncate rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] font-bold text-stone-700">
                        {formatShortCollegeName(postit.college)}
                      </span>
                    </div>

                    <span
                      title="10초 음성 자기소개"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#003876] shadow-2xs"
                    >
                      <Volume2 className="h-3 w-3" />
                    </span>
                  </div>

                  {/* 카드 중앙: 감성적인 별명(큰 폰트) + 한 줄 소개 */}
                  <div className="my-2.5 flex-1">
                    <h2 className="truncate text-[16px] font-extrabold tracking-tight text-stone-900">
                      {postit.nickname}
                    </h2>
                    <p className="mt-1 line-clamp-3 text-[11.5px] font-medium leading-snug text-stone-700">
                      {postit.one_line_bio}
                    </p>
                  </div>

                  {/* 카드 하단: 취향 해시태그 2~3개 + 살짝 블러된 미니 원형 프로필 */}
                  <div className="flex items-end justify-between gap-1.5 pt-1">
                    <div className="flex min-w-0 flex-wrap gap-1">
                      {postit.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white/65 px-1.5 py-0.5 text-[9.5px] font-semibold text-stone-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white/70 shadow-2xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={postit.avatar_url}
                        alt=""
                        className="h-full w-full scale-110 object-cover blur-[3px]"
                      />
                    </div>
                  </div>

                  {/* 우측 하단 종이 모서리 들림 장식 */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 h-3.5 w-3.5 rounded-tl-md bg-black/5 transition-transform group-hover:scale-125"
                  />
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* '랜덤 포스트잇 1장 뽑기' 플로팅 버튼 */}
      <div className="pointer-events-none fixed bottom-20 left-1/2 z-30 flex w-full max-w-[430px] -translate-x-1/2 justify-center px-4">
        <button
          type="button"
          onClick={handleRandomPick}
          disabled={isShuffling}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#003876] px-5 py-3 text-xs font-bold text-white shadow-xl ring-2 ring-[#C9A227]/70 transition hover:bg-[#002855] active:scale-95 disabled:opacity-70"
        >
          <Shuffle className="h-4 w-4 text-[#C9A227]" />
          <span>랜덤 포스트잇 1장 뽑기</span>
          <span className="rounded-full bg-[#C9A227] px-2 py-0.5 text-[10px] font-extrabold text-[#003876]">
            {freePicks > 0 ? "무료" : "5P"}
          </span>
        </button>
      </div>

      {/* 랜덤 뽑기 셔플 애니메이션 오버레이 */}
      <AnimatePresence>
        {isShuffling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#061A33]/75 backdrop-blur-xs"
          >
            <div className="relative flex h-32 w-32 items-center justify-center">
              {["#FFF3B0", "#FFD6E0", "#D6ECFF", "#D4F5E9"].map((bg, i) => (
                <motion.div
                  key={bg}
                  animate={{
                    rotate: [i * 10 - 15, i * -18 + 20, i * 12 - 10],
                    x: [0, i % 2 === 0 ? 28 : -28, 0],
                    y: [0, i < 2 ? -18 : 18, 0],
                    scale: [0.95, 1.08, 0.95],
                  }}
                  transition={{
                    duration: 0.45,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.06,
                  }}
                  className="postit-shadow absolute h-20 w-20 rounded-xl border border-white/60"
                  style={{ backgroundColor: bg }}
                />
              ))}
            </div>
            <p className="mt-5 flex items-center gap-1.5 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-[#C9A227]" />
              오늘의 추천 포스트잇을 뽑는 중...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 포스트잇 상세 모달 */}
      <PostitDetailModal
        postit={selectedPostit}
        campusSlug={campusSlug}
        points={points}
        onPointsSync={(remainingPoints) => {
          setPoints(remainingPoints);
        }}
        onMatched={(match) => {
          setCelebrationMatch(match);
        }}
        onBlockUser={(profileId) => {
          addBlockedId(profileId);
          setBlockedIds(getHiddenProfileIds());
        }}
        onReportUser={(profileId) => {
          addReportedId(profileId);
          setBlockedIds(getHiddenProfileIds());
        }}
        onClose={() => setSelectedPostit(null)}
      />

      {/* 매칭 성공 축하 모달 */}
      <MatchCelebrationModal
        match={celebrationMatch}
        onClose={() => setCelebrationMatch(null)}
      />
    </div>
  );
}
