"use client";

import { motion } from "framer-motion";

interface CampusLoadingScreenProps {
  fullScreen?: boolean;
}

const POSTIT_NOTES = [
  {
    id: "yellow",
    bg: "bg-[#FFF3B0]",
    border: "border-[#F3DF7A]",
    rotate: -11,
    x: -26,
    y: -8,
    delay: 0,
  },
  {
    id: "pink",
    bg: "bg-[#FFD6E0]",
    border: "border-[#F7B6C7]",
    rotate: 9,
    x: 24,
    y: -12,
    delay: 0.18,
  },
  {
    id: "sky",
    bg: "bg-[#D6ECFF]",
    border: "border-[#B3D8FA]",
    rotate: -5,
    x: -14,
    y: 16,
    delay: 0.36,
  },
  {
    id: "mint",
    bg: "bg-[#D4F5E9]",
    border: "border-[#AEE5D1]",
    rotate: 6,
    x: 16,
    y: 12,
    delay: 0.54,
  },
];

export default function CampusLoadingScreen({
  fullScreen = true,
}: CampusLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full flex-col items-center justify-center bg-[#FAF8F5] px-6 ${
        fullScreen ? "min-h-dvh" : "min-h-[60dvh]"
      }`}
    >
      {/* 다채로운 포스트잇 스택 애니메이션 */}
      <div className="relative mb-10 flex h-36 w-44 items-center justify-center">
        {POSTIT_NOTES.map((note, idx) => (
          <motion.div
            key={note.id}
            initial={{
              opacity: 0,
              scale: 0.72,
              y: note.y - 24,
              x: note.x,
              rotate: note.rotate - 8,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: [note.y, note.y - 4, note.y],
              x: note.x,
              rotate: [note.rotate, note.rotate + (idx % 2 === 0 ? 3 : -3), note.rotate],
            }}
            transition={{
              opacity: { duration: 0.35, delay: note.delay },
              scale: { duration: 0.4, delay: note.delay, ease: "easeOut" },
              y: {
                duration: 2.2,
                delay: note.delay + 0.35,
                repeat: Infinity,
                ease: "easeInOut",
              },
              rotate: {
                duration: 2.4,
                delay: note.delay + 0.35,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }}
            className={`postit-shadow absolute h-20 w-20 rounded-md border ${note.bg} ${note.border} p-2.5`}
            style={{ zIndex: idx + 1 }}
          >
            {/* 상단 반투명 테이프 디테일 */}
            <div className="mx-auto -mt-4 mb-2 h-2.5 w-8 rounded-xs bg-white/70 shadow-2xs" />
            {/* 손글씨 느낌의 장식 라인 */}
            <div className="space-y-1.5 pt-1">
              <div className="h-1.5 w-11 rounded-full bg-stone-800/15" />
              <div className="h-1.5 w-8 rounded-full bg-stone-800/10" />
              <div className="h-1.5 w-10 rounded-full bg-stone-800/10" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* 브랜드 뱃지 */}
      <span className="mb-2.5 rounded-full bg-[#0B2545]/8 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#0B2545]">
        INU POST-IT
      </span>

      {/* 요청된 정확한 로딩 문구 + 순차 깜빡이는 점(...) */}
      <p className="flex items-center text-[15px] font-semibold tracking-tight text-[#0B2545]">
        <span>캠퍼스 게시판으로 이동중입니다&nbsp;</span>
        <span className="inline-flex w-5" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                delay: dot * 0.25,
                ease: "easeInOut",
              }}
            >
              .
            </motion.span>
          ))}
        </span>
      </p>
    </div>
  );
}
