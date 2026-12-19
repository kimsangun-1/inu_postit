"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessageCircleHeart, Sparkles } from "lucide-react";
import {
  formatShortCollegeName,
  POSTIT_COLORS,
  type PostitColorKey,
} from "@/lib/constants/onboarding";

export interface MatchCelebrationData {
  myNickname: string;
  myColor: PostitColorKey;
  partnerNickname: string;
  partnerCollege: string;
  partnerColor: PostitColorKey;
  chatRoomPath: string;
}

interface MatchCelebrationModalProps {
  match: MatchCelebrationData | null;
  onClose: () => void;
}

export default function MatchCelebrationModal({
  match,
  onClose,
}: MatchCelebrationModalProps) {
  const myPalette = match
    ? POSTIT_COLORS.find((c) => c.key === match.myColor) ?? POSTIT_COLORS[0]
    : POSTIT_COLORS[0];
  const partnerPalette = match
    ? POSTIT_COLORS.find((c) => c.key === match.partnerColor) ??
      POSTIT_COLORS[1]
    : POSTIT_COLORS[1];

  return (
    <AnimatePresence>
      {match && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-label="매칭 성공 축하"
        >
          {/* 배경 딤 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#061A33]/80 backdrop-blur-sm"
          />

          {/* 축하 카드 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className="relative z-10 w-full max-w-[360px] overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#003876] to-[#061A33] px-6 pt-8 pb-6 text-center text-white shadow-2xl"
          >
            {/* 상단 배지 */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A227]/20 px-3 py-1 text-[11px] font-bold text-[#FFF3B0]">
              <Sparkles className="h-3.5 w-3.5 text-[#C9A227]" />
              IT&apos;S A POST-IT MATCH!
            </span>

            {/* 두 사람의 컬러 포스트잇이 나란히 맞닿는 애니메이션 */}
            <div className="relative my-7 flex h-32 items-center justify-center">
              {/* 내 포스트잇 (왼쪽) */}
              <motion.div
                initial={{ x: -56, rotate: -14, opacity: 0 }}
                animate={{ x: -4, rotate: -6, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 220,
                  damping: 18,
                  delay: 0.1,
                }}
                className="postit-shadow relative flex h-24 w-24 flex-col items-center justify-center rounded-xl border-2 p-2 text-center"
                style={{
                  backgroundColor: myPalette.bg,
                  borderColor: myPalette.border,
                }}
              >
                <div className="absolute -top-2 h-2.5 w-8 rounded-xs bg-white/75" />
                <span className="text-[10px] font-bold text-stone-500">나</span>
                <p className="mt-0.5 line-clamp-1 text-xs font-extrabold text-stone-900">
                  {match.myNickname}
                </p>
              </motion.div>

              {/* 중앙 맞닿는 하트 */}
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: [0, 1.25, 1], rotate: 0 }}
                transition={{ delay: 0.35, duration: 0.45 }}
                className="z-20 -mx-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#C9A227] text-white shadow-lg ring-4 ring-[#003876]"
              >
                <Heart className="h-5 w-5 fill-white" />
              </motion.div>

              {/* 상대 포스트잇 (오른쪽) */}
              <motion.div
                initial={{ x: 56, rotate: 14, opacity: 0 }}
                animate={{ x: 4, rotate: 6, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 220,
                  damping: 18,
                  delay: 0.1,
                }}
                className="postit-shadow relative flex h-24 w-24 flex-col items-center justify-center rounded-xl border-2 p-2 text-center"
                style={{
                  backgroundColor: partnerPalette.bg,
                  borderColor: partnerPalette.border,
                }}
              >
                <div className="absolute -top-2 h-2.5 w-8 rounded-xs bg-white/75" />
                <span className="text-[10px] font-bold text-stone-500">
                  {formatShortCollegeName(match.partnerCollege)}
                </span>
                <p className="mt-0.5 line-clamp-1 text-xs font-extrabold text-stone-900">
                  {match.partnerNickname}
                </p>
              </motion.div>
            </div>

            {/* 축하 문구 */}
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              서로의 포스트잇이 이어졌어요!
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              <strong className="text-[#FFF3B0]">
                {match.partnerNickname}
              </strong>
              님과 1:1 채팅방이 열렸어요.
              <br />
              대화를 나눌수록 상대방의 사진이 선명해집니다.
            </p>

            {/* 1:1 채팅 시작하기 버튼 */}
            <div className="mt-6 space-y-2.5">
              <Link
                href={match.chatRoomPath}
                onClick={onClose}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C9A227] py-3.5 text-sm font-extrabold text-[#003876] shadow-lg transition hover:brightness-105 active:scale-[0.98]"
              >
                <MessageCircleHeart className="h-4.5 w-4.5" />
                1:1 채팅 시작하기
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl py-2.5 text-xs font-semibold text-slate-300 transition hover:text-white"
              >
                게시판 더 둘러보기
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
