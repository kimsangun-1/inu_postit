"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Ban,
  Camera,
  CheckCircle2,
  Coins,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { INU_DUMMY_PROFILES } from "@/lib/data/inu-dummies";
import { getBlockedIds, removeBlockedId } from "@/lib/safety";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import PostitPreviewCard from "@/components/PostitPreviewCard";
import VoiceRecorder from "@/components/VoiceRecorder";
import OnboardingFlow from "@/components/OnboardingFlow";
import {
  getPostitColorByCollege,
  INU_COLLEGES,
  ONE_LINE_BIO_PLACEHOLDER,
  PERSONALITY_TAGS,
  POSTIT_COLORS,
  QNA_PROMPTS,
  STUDENT_YEARS,
} from "@/lib/constants/onboarding";

interface ProfilePageProps {
  params: Promise<{ campus: string }>;
}

const DEFAULT_AVATAR_URL = "/mascot-postit.jpg";

export default function ProfilePage({ params }: ProfilePageProps) {
  const { campus } = use(params);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [loadingMe, setLoadingMe] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [isInuEmail, setIsInuEmail] = useState(false);
  const [hasProfileRow, setHasProfileRow] = useState(false);
  const [balance, setBalance] = useState(30);

  // 내 포스트잇 편집 상태
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState("male");
  const [age, setAge] = useState("22");
  const [college, setCollege] = useState<string>(INU_COLLEGES[5]);
  const [major, setMajor] = useState("");
  const [studentYear, setStudentYear] = useState<string>("24학번");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(DEFAULT_AVATAR_URL);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [oneLineBio, setOneLineBio] = useState("");
  const [q1Answer, setQ1Answer] = useState("");
  const [q2Answer, setQ2Answer] = useState("");
  const [q3Answer, setQ3Answer] = useState("");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [voiceDuration, setVoiceDuration] = useState<number | null>(null);

  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 단과대학에 따른 포스트잇 색상 자동 매핑
  const postitColor = getPostitColorByCollege(college);
  const currentPalette =
    POSTIT_COLORS.find((c) => c.key === postitColor) ?? POSTIT_COLORS[0];

  const loadMe = useCallback(async () => {
    setLoadingMe(true);
    try {
      await Promise.resolve();
      setBlockedIds(getBlockedIds());

      const res = await fetch("/api/me");
      if (!res.ok) return;
      const data = await res.json();

      if (data.authenticated) {
        setAuthenticated(true);
        setAccountEmail(data.user?.email ?? null);
        setIsInuEmail(Boolean(data.user?.isInuEmail));
        if (typeof data.wallet?.balance === "number") {
          setBalance(data.wallet.balance);
        }

        if (data.profile) {
          const p = data.profile;
          setHasProfileRow(true);
          if (p.nickname) setNickname(p.nickname);
          if (p.gender) {
            setGender(
              p.gender === "female" ||
                p.gender === "F" ||
                p.gender === "여" ||
                p.gender === "여성"
                ? "female"
                : "male"
            );
          }
          if (p.age) setAge(String(p.age));
          if (p.college) setCollege(p.college);
          if (p.department) setMajor(p.department);
          if (p.student_year) setStudentYear(p.student_year);
          setAvatarUrl(p.avatar_url || DEFAULT_AVATAR_URL);
          setAvatarFile(null);
          if (Array.isArray(p.vibe_tags)) setTags(p.vibe_tags);
          if (p.one_liner) setOneLineBio(p.one_liner);
          if (p.qna_1) setQ1Answer(p.qna_1);
          if (p.qna_2) setQ2Answer(p.qna_2);
          if (p.qna_3) setQ3Answer(p.qna_3);
          if (p.voice_url) setVoicePreviewUrl(p.voice_url);
          if (p.voice_duration) setVoiceDuration(Number(p.voice_duration));
        } else {
          setHasProfileRow(false);
        }
      } else {
        setAuthenticated(false);
        setHasProfileRow(false);
      }
    } catch {
      setHasProfileRow(false);
    } finally {
      setLoadingMe(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadMe());
  }, [loadMe]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 3) return prev;
      return [...prev, tag];
    });
  };

  const handleAddCustomTag = () => {
    const cleaned = customTagInput.trim().replace(/^#+/, "").replace(/\s+/g, "");
    if (!cleaned || tags.length >= 3) return;
    const formatted = `#${cleaned.slice(0, 10)}`;
    if (!tags.includes(formatted)) {
      setTags((prev) => [...prev, formatted]);
    }
    setCustomTagInput("");
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("이미지 파일만 선택할 수 있습니다.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("프로필 사진은 5MB 이하로 선택해 주세요.");
      return;
    }

    if (avatarUrl && avatarUrl.startsWith("blob:")) {
      URL.revokeObjectURL(avatarUrl);
    }
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
    showToast("새 프로필 사진이 선택되었습니다. 하단 저장 버튼을 눌러주세요!");
  };

  const handleUseDefaultAvatar = () => {
    if (avatarUrl && avatarUrl.startsWith("blob:")) {
      URL.revokeObjectURL(avatarUrl);
    }
    setAvatarFile(null);
    setAvatarUrl(DEFAULT_AVATAR_URL);
    showToast("기본 이미지로 변경되었습니다. 하단 저장 버튼을 눌러주세요!");
  };

  const handleSavePostit = async () => {
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let uploadedAvatarUrl = avatarUrl || DEFAULT_AVATAR_URL;
      let uploadedVoiceUrl = voicePreviewUrl || "";

      if (user && avatarFile) {
        const ext = avatarFile.name.split(".").pop() || "jpg";
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("avatars")
          .upload(path, avatarFile, { cacheControl: "3600", upsert: true });

        if (uploadErr) {
          throw new Error(`프로필 사진 업로드 실패: ${uploadErr.message}`);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("avatars").getPublicUrl(path);
        uploadedAvatarUrl = publicUrl;
      }

      if (user && voiceFile) {
        const ext = voiceFile.name.split(".").pop() || "webm";
        const path = `${user.id}/voice-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("voices")
          .upload(path, voiceFile, { cacheControl: "3600", upsert: true });

        if (!uploadErr) {
          const {
            data: { publicUrl },
          } = supabase.storage.from("voices").getPublicUrl(path);
          uploadedVoiceUrl = publicUrl;
        }
      }

      if (user) {
        const res = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campusSlug: campus,
            nickname,
            gender,
            age: Number(age) || 22,
            college,
            major,
            studentYear,
            postitColor,
            tags,
            oneLineBio,
            q1Answer,
            q2Answer,
            q3Answer,
            avatarUrl: uploadedAvatarUrl,
            voiceUrl: uploadedVoiceUrl,
            voiceDuration,
          }),
        });

        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.error || "포스트잇 저장에 실패했습니다.");
        }
        setAvatarUrl(uploadedAvatarUrl);
        setAvatarFile(null);
        showToast("내 포스트잇과 프로필 사진이 저장되었습니다!");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "저장 중 오류가 발생했습니다."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = (id: string, targetNickname: string) => {
    const next = removeBlockedId(id);
    setBlockedIds(next);
    showToast(`${targetNickname}님의 차단을 해제했습니다.`);
  };

  const blockedUsers = blockedIds.map((id) => {
    const found = INU_DUMMY_PROFILES.find((d) => d.id === id);
    return {
      id,
      nickname: found?.nickname ?? "차단된 학우",
      college: found?.college ?? "인천대학교",
    };
  });

  if (loadingMe) {
    return (
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center bg-[#FAF8F5] text-[#003876]">
        <Loader2 className="h-7 w-7 animate-spin" />
        <p className="mt-2.5 text-xs font-semibold">
          내 포스트잇 정보를 불러오는 중...
        </p>
      </div>
    );
  }

  // 처음 들어온 사람(포스트잇 미등록)은 온보딩 등록 화면 표시
  if (!hasProfileRow) {
    return (
      <OnboardingFlow
        campus={campus}
        authenticated={authenticated}
        onCompleted={() => {
          void loadMe();
        }}
      />
    );
  }

  // 등록 완료 후: 내 포스트잇 미리보기 & 수정 화면
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col bg-[#FAF8F5]">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 bg-[#003876] px-5 pt-5 pb-5 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C9A227] uppercase">
              MY PAGE
            </p>
            <h1 className="text-lg font-bold tracking-tight">마이페이지</h1>
          </div>

          <Link
            href={`/${campus}/shop`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-[#FFF3B0] hover:bg-white/25"
          >
            <Coins className="h-3.5 w-3.5 text-[#C9A227]" />
            유니 포인트 {balance.toLocaleString()}P
          </Link>
        </div>

        {/* 연동된 학교/구글 ID 상태 배지 */}
        {authenticated && accountEmail && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 truncate font-semibold text-white">
              <BadgeCheck className="h-4 w-4 shrink-0 text-[#C9A227]" />
              <span className="truncate">{accountEmail}</span>
            </span>
            <span className="shrink-0 rounded-md bg-[#C9A227]/25 px-2 py-0.5 text-[10px] font-bold text-[#FFF3B0]">
              {isInuEmail ? "학교 ID 연동" : "구글 ID 연동"}
            </span>
          </div>
        )}
      </header>

      {/* 토스트 알림 */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 left-1/2 z-50 w-[90%] max-w-[360px] -translate-x-1/2"
          >
            <div className="flex items-center gap-2 rounded-2xl bg-[#003876] px-4 py-3 text-xs font-bold text-white shadow-xl ring-2 ring-[#C9A227]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C9A227]" />
              <span>{toastMsg}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 space-y-6 px-5 py-5">
        {/* 1. 구글 / 학교 ID 계정 상태 */}
        <section>
          <GoogleLoginButton nextPath={`/${campus}/profile`} />
        </section>

        {/* 2. 내 포스트잇 미리보기 & 바로 수정 */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#003876]">
              내 포스트잇 미리보기 &amp; 수정
            </h2>
          </div>

          <PostitPreviewCard
            nickname={nickname}
            gender={gender}
            age={age}
            college={college}
            major={major}
            studentYear={studentYear}
            color={postitColor}
            tags={tags}
            oneLineBio={oneLineBio}
            avatarPreviewUrl={avatarUrl}
            hasVoice={Boolean(voicePreviewUrl)}
            voiceDuration={voiceDuration}
            clearAvatar
          />

          {/* 프로필 사진 변경 (블러·잠금 없이 선명하게 표시 + 사진 보관함/파일 선택 & 기본 이미지) */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#003876]/15 bg-stone-100 shadow-2xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl || DEFAULT_AVATAR_URL}
                  alt="내 프로필 사진"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-xs font-extrabold text-[#003876]">
                    프로필 사진 관리
                  </p>
                  <p className="text-[11px] text-stone-400">
                    사진 보관함이나 파일에서 새 프로필을 바로 등록할 수 있어요
                  </p>
                </div>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#003876] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#002855] active:scale-95"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#C9A227]" />
                    사진 변경 (앨범/파일)
                  </button>
                  <button
                    type="button"
                    onClick={handleUseDefaultAvatar}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 active:scale-95"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-[#003876]" />
                    기본 이미지
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            {/* 기본 정보 */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-stone-700">
                  닉네임
                </label>
                <input
                  type="text"
                  maxLength={14}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="ex) 송도 카리나, 인천시 송강"
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs outline-none focus:border-[#003876] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700">
                  학번
                </label>
                <select
                  value={studentYear}
                  onChange={(e) => setStudentYear(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-2 text-xs outline-none focus:border-[#003876] focus:bg-white"
                >
                  {STUDENT_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-stone-700">
                  단과대학 (색상 자동 연동)
                </label>
                <select
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-2 text-xs outline-none focus:border-[#003876] focus:bg-white"
                >
                  {INU_COLLEGES.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700">
                  학과
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs outline-none focus:border-[#003876] focus:bg-white"
                />
              </div>
            </div>

            {/* 단과대별 색상 안내 배지 */}
            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2"
              style={{
                backgroundColor: currentPalette.bg,
                borderColor: currentPalette.border,
              }}
            >
              <span
                className="text-[11px] font-bold"
                style={{ color: currentPalette.text }}
              >
                {college} 전용 포스트잇 컬러 · {currentPalette.label}
              </span>
              <span className="text-[10px] font-semibold text-stone-600">
                대학별 자동 적용
              </span>
            </div>

            {/* 취향 태그 (상위 카테고리 + 직접 입력) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-700">
                  취향 태그 (최대 3개 · 직접 입력 가능)
                </label>
                <span className="text-[11px] font-semibold text-[#003876]">
                  {tags.length} / 3
                </span>
              </div>

              {tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-[#003876] px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => toggleTag(tag)}
                        aria-label={`${tag} 제거`}
                        className="rounded-full p-0.5 hover:bg-white/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  maxLength={11}
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  placeholder="직접 입력 (예: 볼링, 등산, 코딩)"
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs outline-none focus:border-[#003876] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  disabled={tags.length >= 3 || !customTagInput.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#003876] px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  추가
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {PERSONALITY_TAGS.map((tag) => {
                  const isSelected = tags.includes(tag);
                  const disabled = !isSelected && tags.length >= 3;
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        isSelected
                          ? "bg-[#003876]/15 text-[#003876] ring-1 ring-[#003876]"
                          : "bg-stone-100 text-stone-600 disabled:opacity-40"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 한 줄 소개 */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-700">
                  한 줄 소개 (성격·특징, 최대 35자)
                </label>
                <span className="text-[11px] text-stone-400">
                  {oneLineBio.length} / 35
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-stone-400">
                키, 학점, 성격, 하고 있는 동아리 등을 자유롭게 적어보세요!
              </p>
              <input
                type="text"
                maxLength={35}
                value={oneLineBio}
                onChange={(e) => setOneLineBio(e.target.value)}
                placeholder={ONE_LINE_BIO_PLACEHOLDER}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-xs outline-none focus:border-[#003876] focus:bg-white"
              />
            </div>

            {/* 3문답 */}
            <div className="space-y-3 border-t border-stone-100 pt-3">
              <p className="text-xs font-bold text-[#003876]">3문답 수정</p>
              {QNA_PROMPTS.map((q) => {
                const val =
                  q.key === "q1"
                    ? q1Answer
                    : q.key === "q2"
                      ? q2Answer
                      : q3Answer;
                const setter =
                  q.key === "q1"
                    ? setQ1Answer
                    : q.key === "q2"
                      ? setQ2Answer
                      : setQ3Answer;

                return (
                  <div key={q.key}>
                    <label className="block text-xs font-semibold text-stone-700">
                      {q.label}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={120}
                      value={val}
                      onChange={(e) => setter(e.target.value)}
                      placeholder={q.placeholder}
                      className="mt-1.5 w-full resize-none rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs leading-relaxed outline-none focus:border-[#003876] focus:bg-white"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 10초 음성 자기소개 재녹음 */}
          <VoiceRecorder
            audioUrl={voicePreviewUrl}
            durationSec={voiceDuration}
            onChange={(file, previewUrl, duration) => {
              setVoiceFile(file);
              setVoicePreviewUrl(previewUrl);
              setVoiceDuration(duration);
            }}
          />

          {/* 저장 버튼 */}
          <button
            type="button"
            disabled={saving}
            onClick={handleSavePostit}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#003876] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#002855] active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                저장하는 중...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 text-[#C9A227]" />
                내 포스트잇 저장하기
              </>
            )}
          </button>
        </section>

        {/* 3. 차단한 사용자 관리 */}
        <section className="space-y-3 pb-4">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#003876]">
            <ShieldCheck className="h-4 w-4 text-[#C9A227]" />
            차단한 사용자 관리 ({blockedUsers.length})
          </h2>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            {blockedUsers.length === 0 ? (
              <p className="py-3 text-center text-xs text-stone-400">
                차단한 사용자가 없습니다.
              </p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {blockedUsers.map((u) => (
                  <li
                    key={u.id}
                    className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2">
                      <Ban className="h-4 w-4 text-rose-500" />
                      <div>
                        <p className="text-xs font-bold text-stone-800">
                          {u.nickname}
                        </p>
                        <p className="text-[10px] text-stone-400">
                          {u.college}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(u.id, u.nickname)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-semibold text-stone-600 hover:bg-stone-50"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-[#003876]" />
                      차단 해제
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
