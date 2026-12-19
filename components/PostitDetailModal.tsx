"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Ban,
  Coins,
  Flag,
  Heart,
  Loader2,
  Lock,
  MoreVertical,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatShortCollegeName,
  POSTIT_COLORS,
  QNA_PROMPTS,
} from "@/lib/constants/onboarding";
import type { DummyProfile } from "@/lib/data/inu-dummies";
import VoiceSamplePlayer from "@/components/VoiceSamplePlayer";
import type { MatchCelebrationData } from "@/components/MatchCelebrationModal";
import { loadChatMessages, saveChatMessages } from "@/lib/chat-storage";

export type BoardPostit = Omit<
  DummyProfile,
  "is_dummy" | "guaranteed_match"
> & {
  is_dummy?: boolean;
  guaranteed_match?: boolean;
};

interface PostitDetailModalProps {
  postit: BoardPostit | null;
  campusSlug: string;
  points: number;
  onPointsSync: (remainingPoints: number) => void;
  onMatched: (match: MatchCelebrationData) => void;
  onBlockUser: (profileId: string) => void;
  onReportUser: (profileId: string) => void;
  onClose: () => void;
}

const LIKE_COST = 10;

export default function PostitDetailModal({
  postit,
  campusSlug,
  points,
  onPointsSync,
  onMatched,
  onBlockUser,
  onReportUser,
  onClose,
}: PostitDetailModalProps) {
  const [sendingLike, setSendingLike] = useState(false);
  const [showPointConfirm, setShowPointConfirm] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [likeSentMessage, setLikeSentMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClose = () => {
    setLikeSentMessage(null);
    setErrorMsg(null);
    setShowPointConfirm(false);
    setShowShopModal(false);
    setShowMoreMenu(false);
    onClose();
  };

  const executeSendLike = async () => {
    if (!postit || sendingLike) return;

    if (points < LIKE_COST) {
      setShowPointConfirm(false);
      setShowShopModal(true);
      return;
    }

    setSendingLike(true);
    setErrorMsg(null);
    setShowPointConfirm(false);

    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetProfileId: postit.id,
          campusSlug,
          demoPoints: points,
        }),
      });
      const data = await res.json();

      if (res.status === 402 || data.code === "INSUFFICIENT_POINTS") {
        setShowShopModal(true);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "호감 전송에 실패했습니다.");
      }

      if (typeof data.remainingPoints === "number") {
        onPointsSync(data.remainingPoints);
      }

      if (data.matched && data.chatRoomPath) {
        // 새로 매칭된 채팅방을 안 읽음 1개로 등록 (채팅 탭 배지 즉시 반영)
        if (data.matchId && !loadChatMessages(data.matchId)) {
          saveChatMessages(
            data.matchId,
            postit.id,
            [
              {
                id: `welcome-${data.matchId}`,
                sender: "partner",
                content: `안녕하세요! ${postit.college} ${postit.nickname}입니다 😊 포스트잇 이어져서 반가워요!`,
                createdAt: new Date().toISOString(),
              },
            ],
            { unreadCount: 1 }
          );
        }

        const celebration: MatchCelebrationData = {
          myNickname: "내 포스트잇",
          myColor: "yellow",
          partnerNickname: postit.nickname,
          partnerCollege: postit.college,
          partnerColor: postit.postit_color,
          chatRoomPath: data.chatRoomPath,
        };
        handleClose();
        onMatched(celebration);
      } else {
        setLikeSentMessage(
          data.message ||
            `${postit.nickname}님에게 10P 호감을 보냈어요! 상대방도 10P 호감을 보내면 매칭됩니다.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "오류가 발생했습니다."
      );
    } finally {
      setSendingLike(false);
    }
  };

  const handleLikeButtonClick = () => {
    setErrorMsg(null);
    if (points < LIKE_COST) {
      setShowShopModal(true);
    } else {
      setShowPointConfirm(true);
    }
  };

  const handleReport = () => {
    if (!postit) return;
    setShowMoreMenu(false);
    onReportUser(postit.id);
    handleClose();
  };

  const handleBlock = () => {
    if (!postit) return;
    setShowMoreMenu(false);
    onBlockUser(postit.id);
    handleClose();
  };

  const palette = postit
    ? POSTIT_COLORS.find((c) => c.key === postit.postit_color) ??
      POSTIT_COLORS[0]
    : POSTIT_COLORS[0];

  return (
    <AnimatePresence>
      {postit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${postit.nickname} 포스트잇 상세`}
        >
          {/* 배경 딤 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#061A33]/65 backdrop-blur-xs"
          />

          {/* 종이 모서리가 들리며 떼어지는 모달 카드 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.84, y: 28, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 24, rotate: 3 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="postit-shadow relative z-10 flex max-h-[88dvh] w-full max-w-[392px] flex-col overflow-hidden rounded-3xl border-2"
            style={{
              backgroundColor: palette.bg,
              borderColor: palette.border,
            }}
          >
            {/* 상단 마스킹 테이프 장식 */}
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 h-3 w-16 rounded-xs bg-white/75 shadow-2xs"
            />

            {/* 우측 상단 점 3개 메뉴 (신고하기 / 차단하기) + 닫기 버튼 */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMoreMenu((prev) => !prev)}
                  aria-label="더보기 메뉴"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/75 text-stone-700 shadow-2xs transition hover:bg-white"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {showMoreMenu && (
                  <div className="absolute top-10 right-0 w-36 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={handleReport}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Flag className="h-3.5 w-3.5 text-amber-600" />
                      신고하기
                    </button>
                    <button
                      type="button"
                      onClick={handleBlock}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      차단하기
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="닫기"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/75 text-stone-700 shadow-2xs transition hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 스크롤 본문 */}
            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 pt-2 pb-5">
              {/* 1. 프로필 헤더 */}
              <div className="flex flex-col items-center text-center">
                <div className="relative h-24 w-24 overflow-hidden rounded-full border-[3px] border-white bg-white/80 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={postit.avatar_url}
                    alt={`${postit.nickname} 프로필`}
                    className="h-full w-full scale-110 object-cover blur-lg"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-[#003876]/15">
                    <Lock className="h-5 w-5 text-white drop-shadow-sm" />
                  </div>
                </div>

                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#003876] shadow-2xs">
                  <Sparkles className="h-3 w-3 text-[#C9A227]" />
                  대화를 나누면 사진이 서서히 선명해져요
                </span>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#003876] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <BadgeCheck className="h-3 w-3 text-[#C9A227]" />
                    INU 재학생 인증
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: palette.badgeBg,
                      color: palette.text,
                    }}
                  >
                    {formatShortCollegeName(postit.college)}
                  </span>
                </div>

                <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-stone-900">
                  {postit.nickname}
                  <span className="ml-1.5 text-sm font-semibold text-stone-600">
                    {postit.age}세
                  </span>
                </h2>
                <p className="mt-0.5 text-xs font-medium text-stone-600">
                  {postit.college} · {postit.major} · {postit.student_year}
                </p>
              </div>

              {/* 한 줄 소개 & 태그 */}
              <div className="rounded-2xl bg-white/75 px-4 py-3 text-center shadow-2xs">
                <p className="text-sm font-bold leading-snug text-stone-900">
                  “{postit.one_line_bio}”
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {postit.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#003876] shadow-2xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* 2. 10초 음성 자기소개 플레이어 */}
              <VoiceSamplePlayer
                voiceUrl={postit.voice_url}
                voiceScript={postit.is_dummy ? postit.voice_script : undefined}
                baseToneHz={postit.voice_tone_hz}
              />

              {/* 3. 3문답 영역 */}
              <div className="space-y-2.5">
                {QNA_PROMPTS.map((q, idx) => {
                  const answer =
                    q.key === "q1"
                      ? postit.q1_answer
                      : q.key === "q2"
                        ? postit.q2_answer
                        : postit.q3_answer;
                  return (
                    <div
                      key={q.key}
                      className="relative rounded-2xl border border-black/5 bg-[#FFFDF9]/90 px-4 py-3 shadow-2xs"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-3 left-0 h-5 w-1 rounded-r-full bg-[#003876]"
                      />
                      <p className="pl-1.5 text-[11px] font-bold text-[#003876]">
                        {q.label}
                      </p>
                      <p className="mt-1.5 pl-1.5 text-xs leading-relaxed text-stone-700">
                        {answer || `Q${idx + 1} 답변이 아직 작성되지 않았어요.`}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* 에러 메시지 */}
              {errorMsg && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">
                  {errorMsg}
                </p>
              )}

            </div>

            {/* 4. 하단 액션 버튼: 왼쪽 '다시 붙여두기' / 오른쪽 '호감 보내기 10P' */}
            <div className="flex items-center gap-2.5 border-t border-black/5 bg-white/75 px-4 py-3.5 backdrop-blur-xs">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-2xl border border-stone-300 bg-white px-4 py-3 text-xs font-bold text-stone-700 transition hover:bg-stone-50 active:scale-[0.98]"
              >
                다시 붙여두기
              </button>

              <button
                type="button"
                disabled={sendingLike}
                onClick={handleLikeButtonClick}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#003876] py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
              >
                {sendingLike ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    전송 중...
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4 fill-[#C9A227] text-[#C9A227]" />
                    <span>호감 보내기</span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#FFF9E6]">
                      <Coins className="h-2.5 w-2.5 text-[#C9A227]" />
                      10P
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* 호감 전송 완료 오버레이 (상대방 10P 수락 대기) */}
            <AnimatePresence>
              {likeSentMessage && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-[#061A33]/55 p-5 backdrop-blur-xs"
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-[310px] rounded-2xl border border-[#C9A227]/60 bg-white p-5 text-center shadow-2xl"
                  >
                    <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                      <Heart className="h-5 w-5 fill-rose-500" />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#003876]">
                      10P 호감 전송 완료!
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                      {likeSentMessage}
                    </p>
                    <p className="mt-2 rounded-lg bg-stone-100 py-1.5 text-[11px] font-bold text-[#003876]">
                      남은 유니 포인트: {points}P
                    </p>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="mt-4 w-full rounded-xl bg-[#003876] py-2.5 text-xs font-bold text-white hover:bg-[#002855]"
                    >
                      확인
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 호감 보내기 10P 차감 확인 오버레이 (스크롤 위치와 무관하게 중앙 표시) */}
            <AnimatePresence>
              {showPointConfirm && !likeSentMessage && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-[#061A33]/55 p-5 backdrop-blur-xs"
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-[310px] rounded-2xl border border-[#C9A227]/60 bg-white p-5 text-center shadow-2xl"
                  >
                    <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3B0] text-[#003876]">
                      <Coins className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#003876]">
                      유니 포인트 10P로 호감 보내기
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                      <strong>{postit.nickname}</strong>님에게 호감을 보내면{" "}
                      <strong>10P</strong>가 차감됩니다.
                      <br />
                      상대방도 10P 호감을 보내면 매칭이 성사돼요!
                    </p>
                    <p className="mt-2 rounded-lg bg-stone-100 py-1.5 text-[11px] font-bold text-[#003876]">
                      보유 {points}P → 전송 후 {Math.max(0, points - LIKE_COST)}P
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPointConfirm(false)}
                        className="flex-1 rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        disabled={sendingLike}
                        onClick={executeSendLike}
                        className="flex-1 rounded-xl bg-[#003876] py-2.5 text-xs font-bold text-white hover:bg-[#002855] disabled:opacity-60"
                      >
                        {sendingLike ? "전송 중..." : "10P 보내기"}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 유니 포인트 부족 시 상점 이동 오버레이 (스크롤 위치와 무관하게 중앙 표시) */}
            <AnimatePresence>
              {showShopModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-[#061A33]/55 p-5 backdrop-blur-xs"
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-[310px] rounded-2xl border border-[#003876]/20 bg-white p-5 text-center shadow-2xl"
                  >
                    <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3B0] text-[#003876]">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-extrabold text-[#003876]">
                      유니 포인트가 부족해요! (보유: {points}P)
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                      호감 보내기에는 유니 포인트 10P가 필요합니다.
                      <br />
                      유니 포인트 상점에서 충전해 보세요.
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowShopModal(false)}
                        className="flex-1 rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-600"
                      >
                        닫기
                      </button>
                      <Link
                        href={`/${campusSlug}/shop`}
                        onClick={handleClose}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#003876] py-2.5 text-xs font-bold text-white"
                      >
                        <Coins className="h-3.5 w-3.5 text-[#C9A227]" />
                        상점으로 이동
                      </Link>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
