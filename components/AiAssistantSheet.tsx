"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Loader2,
  MapPin,
  MessageSquareHeart,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type {
  DateCourseItem,
  IcebreakerItem,
} from "@/app/api/ai-assistant/route";

interface AiAssistantSheetProps {
  open: boolean;
  campusSlug: string;
  partner: {
    nickname: string;
    major: string;
    tags: string[];
    q1_answer?: string;
    q2_answer?: string;
    q3_answer?: string;
  };
  onClose: () => void;
  onSelectIcebreaker: (message: string) => void;
  onShareCourse: (formattedCourseMessage: string) => void;
}

const STYLE_BADGE_COLORS: Record<string, string> = {
  "부드러운 공감형": "bg-[#FFD6E0] text-[#7A1C3A]",
  "센스 유머형": "bg-[#FFF3B0] text-[#5C4700]",
  "취향 직진형": "bg-[#D6ECFF] text-[#0C4A6E]",
};

export default function AiAssistantSheet({
  open,
  campusSlug,
  partner,
  onClose,
  onSelectIcebreaker,
  onShareCourse,
}: AiAssistantSheetProps) {
  const [activeTab, setActiveTab] = useState<"icebreaker" | "course">(
    "icebreaker"
  );
  const [loading, setLoading] = useState(false);
  const [icebreakers, setIcebreakers] = useState<IcebreakerItem[]>([]);
  const [dateCourses, setDateCourses] = useState<DateCourseItem[]>([]);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campusSlug,
          partnerProfile: {
            nickname: partner.nickname,
            major: partner.major,
            tags: partner.tags,
            q1Answer: partner.q1_answer,
            q2Answer: partner.q2_answer,
            q3Answer: partner.q3_answer,
          },
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.icebreakers)) {
        setIcebreakers(data.icebreakers);
      }
      if (Array.isArray(data.dateCourses)) {
        setDateCourses(data.dateCourses);
      }
      setLoadedOnce(true);
    } finally {
      setLoading(false);
    }
  }, [campusSlug, partner]);

  useEffect(() => {
    if (open && !loadedOnce && !loading) {
      void Promise.resolve().then(() => fetchSuggestions());
    }
  }, [open, loadedOnce, loading, fetchSuggestions]);

  const handleShareCourse = (course: DateCourseItem) => {
    const formatted = `✨ AI 추천 송도 데이트 코스 ✨\n📍 ${course.title} (${course.duration})\n🗺️ 동선: ${course.route}\n💡 ${course.reason}\n\n우리 나중에 이 코스 같이 가볼래요? 😊`;
    onShareCourse(formatted);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="AI 데이트·멘트 도우미"
        >
          {/* 배경 딤 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#061A33]/60 backdrop-blur-xs"
          />

          {/* 바텀시트 본체 */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[80dvh] w-full max-w-[430px] flex-col rounded-t-3xl bg-[#FAF8F5] shadow-2xl"
          >
            {/* 드래그 핸들 */}
            <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-stone-300" />

            {/* 헤더 */}
            <div className="flex items-center justify-between px-5 pt-3 pb-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#003876] text-[#C9A227]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#003876]">
                    AI 데이트·멘트 도우미
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    {partner.nickname}님 취향에 딱 맞춰 추천해 드려요
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={fetchSuggestions}
                  disabled={loading}
                  aria-label="다시 추천받기"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-200/70 disabled:opacity-40"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="닫기"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-200/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 2개 탭 */}
            <div className="px-5 pt-1 pb-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-stone-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("icebreaker")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    activeTab === "icebreaker"
                      ? "bg-[#003876] text-white shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <MessageSquareHeart className="h-3.5 w-3.5" />
                  어색함 깨는 첫 멘트 추천
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("course")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    activeTab === "course"
                      ? "bg-[#003876] text-white shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  INU·송도 맞춤 데이트 코스
                </button>
              </div>
            </div>

            {/* 콘텐츠 영역 */}
            <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#003876]" />
                  <p className="mt-3 text-xs font-semibold text-[#003876]">
                    Gemini AI가 두 분의 포스트잇을 분석하고 있어요...
                  </p>
                </div>
              ) : activeTab === "icebreaker" ? (
                <div className="space-y-3">
                  <p className="text-[11px] font-medium text-stone-500">
                    마음에 드는 카드를 탭하면 채팅 입력창에 바로 자동 입력돼요!
                  </p>
                  {icebreakers.map((item, idx) => (
                    <button
                      key={`${item.style}-${idx}`}
                      type="button"
                      onClick={() => {
                        onSelectIcebreaker(item.message);
                        onClose();
                      }}
                      className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-[#003876]/40 active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            STYLE_BADGE_COLORS[item.style] ||
                            "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {item.style}
                        </span>
                        <span className="text-[10px] font-semibold text-[#003876]">
                          탭하여 입력 →
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold leading-relaxed text-stone-800">
                        “{item.message}”
                      </p>
                      <p className="mt-1.5 text-[11px] text-stone-500">
                        💡 {item.tip}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {dateCourses.map((course, idx) => (
                    <div
                      key={`${course.title}-${idx}`}
                      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-[#003876]">
                          {course.title}
                        </h3>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF3B0] px-2.5 py-0.5 text-[10px] font-bold text-[#5C4700]">
                          <Clock className="h-3 w-3" />
                          {course.duration}
                        </span>
                      </div>

                      <div className="mt-2.5 rounded-xl bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-stone-700">
                        🗺️ {course.route}
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-stone-600">
                        {course.reason}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleShareCourse(course)}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#003876] py-2.5 text-xs font-bold text-white transition hover:bg-[#002855] active:scale-[0.98]"
                      >
                        <Send className="h-3.5 w-3.5 text-[#C9A227]" />
                        채팅방에 코스 공유하기
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
