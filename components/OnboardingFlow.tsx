"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import VoiceRecorder from "@/components/VoiceRecorder";
import PostitPreviewCard from "@/components/PostitPreviewCard";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import {
  getPostitColorByCollege,
  INU_COLLEGES,
  ONE_LINE_BIO_PLACEHOLDER,
  PERSONALITY_TAGS,
  POSTIT_COLORS,
  QNA_PROMPTS,
  STUDENT_YEARS,
} from "@/lib/constants/onboarding";

interface OnboardingFlowProps {
  campus: string;
  authenticated?: boolean;
  onCompleted?: () => void;
  onCancelReRegister?: () => void;
}

const STEP_TITLES = [
  { step: 1, title: "기본 정보", subtitle: "단과대학에 맞춰 포스트잇 색상이 자동 지정돼요" },
  { step: 2, title: "포스트잇 꾸미기", subtitle: "취향 태그와 성격 한 줄 소개, 3문답을 채워보세요" },
  { step: 3, title: "사진 & 10초 음성", subtitle: "블러 사진과 목소리로 매력을 전해요" },
];

export default function OnboardingFlow({
  campus,
  authenticated = true,
  onCompleted,
  onCancelReRegister,
}: OnboardingFlowProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: 기본 정보
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [age, setAge] = useState("");
  const [college, setCollege] = useState<string>(INU_COLLEGES[0]);
  const [major, setMajor] = useState("");
  const [studentYear, setStudentYear] = useState<string>("24학번");

  // Step 2: 포스트잇 꾸미기 (색상은 단과대학에 따라 자동 결정)
  const postitColor = getPostitColorByCollege(college);
  const currentPalette =
    POSTIT_COLORS.find((c) => c.key === postitColor) ?? POSTIT_COLORS[0];

  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [oneLineBio, setOneLineBio] = useState("");
  const [q1Answer, setQ1Answer] = useState("");
  const [q2Answer, setQ2Answer] = useState("");
  const [q3Answer, setQ3Answer] = useState("");

  // Step 3: 프로필 사진 & 10초 음성
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [voiceDuration, setVoiceDuration] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleTag = (tag: string) => {
    setErrorMsg(null);
    setTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, tag];
    });
  };

  const handleAddCustomTag = () => {
    setErrorMsg(null);
    const cleaned = customTagInput.trim().replace(/^#+/, "").replace(/\s+/g, "");
    if (!cleaned) return;
    if (tags.length >= 3) {
      setErrorMsg("취향 태그는 최대 3개까지 등록할 수 있어요.");
      return;
    }
    const formatted = `#${cleaned.slice(0, 10)}`;
    if (!tags.includes(formatted)) {
      setTags((prev) => [...prev, formatted]);
    }
    setCustomTagInput("");
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("프로필 사진은 5MB 이하로 업로드해 주세요.");
      return;
    }

    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const validateStep = (targetStep: 1 | 2 | 3): boolean => {
    setErrorMsg(null);

    if (targetStep === 1) {
      if (!nickname.trim()) {
        setErrorMsg("닉네임을 입력해 주세요.");
        return false;
      }
      if (!gender) {
        setErrorMsg("성별을 선택해 주세요.");
        return false;
      }
      const parsedAge = Number(age);
      if (!parsedAge || parsedAge < 18 || parsedAge > 35) {
        setErrorMsg("나이를 정확히 입력해 주세요 (18~35세).");
        return false;
      }
      if (!major.trim()) {
        setErrorMsg("학과를 입력해 주세요.");
        return false;
      }
      return true;
    }

    if (targetStep === 2) {
      if (tags.length === 0) {
        setErrorMsg("취향 태그를 최소 1개 이상 선택하거나 입력해 주세요.");
        return false;
      }
      if (!oneLineBio.trim()) {
        setErrorMsg("한 줄 소개를 입력해 주세요.");
        return false;
      }
      if (!q1Answer.trim() || !q2Answer.trim() || !q3Answer.trim()) {
        setErrorMsg("3문답을 모두 작성해 주세요.");
        return false;
      }
      return true;
    }

    if (targetStep === 3) {
      if (!avatarFile) {
        setErrorMsg("프로필 사진 1장을 업로드해 주세요.");
        return false;
      }
      if (!voiceFile) {
        setErrorMsg("10초 음성 자기소개를 녹음하거나 업로드해 주세요.");
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : prev));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    if (!avatarFile || !voiceFile) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg("로그인이 필요합니다. 상단의 구글 로그인을 먼저 진행해 주세요.");
        setSubmitting(false);
        return;
      }

      // 1. 프로필 사진 -> Supabase Storage 'avatars' 버킷 업로드
      const avatarExt = avatarFile.name.split(".").pop() || "jpg";
      const avatarPath = `${user.id}/avatar-${Date.now()}.${avatarExt}`;
      const { error: avatarUploadError } = await supabase.storage
        .from("avatars")
        .upload(avatarPath, avatarFile, {
          cacheControl: "3600",
          upsert: true,
        });

      if (avatarUploadError) {
        throw new Error(`사진 업로드 실패: ${avatarUploadError.message}`);
      }

      const {
        data: { publicUrl: avatarUrl },
      } = supabase.storage.from("avatars").getPublicUrl(avatarPath);

      // 2. 10초 음성 -> Supabase Storage 'voices' 버킷 업로드
      const voiceExt = voiceFile.name.split(".").pop() || "webm";
      const voicePath = `${user.id}/voice-${Date.now()}.${voiceExt}`;
      const { error: voiceUploadError } = await supabase.storage
        .from("voices")
        .upload(voicePath, voiceFile, {
          cacheControl: "3600",
          upsert: true,
        });

      if (voiceUploadError) {
        throw new Error(`음성 업로드 실패: ${voiceUploadError.message}`);
      }

      const {
        data: { publicUrl: voiceUrl },
      } = supabase.storage.from("voices").getPublicUrl(voicePath);

      // 3. 프로필 저장 및 가입 환영 유니 포인트 30P 지급 API 호출
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campusSlug: campus,
          nickname,
          gender,
          age: Number(age),
          college,
          major,
          studentYear,
          postitColor,
          tags,
          oneLineBio,
          q1Answer,
          q2Answer,
          q3Answer,
          avatarUrl,
          voiceUrl,
          voiceDuration,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "포스트잇 저장 중 오류가 발생했습니다.");
      }

      if (onCompleted) {
        onCompleted();
      } else {
        router.push(`/${campus}/profile`);
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "등록 중 오류가 발생했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const currentStepInfo = STEP_TITLES[step - 1];

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col bg-[#FAF8F5]">
      {/* 상단 고정 헤더 & 스텝 바 */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF8F5]/95 px-5 pt-4 pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#C9A227]">
              STEP {step} / 3 · 내 포스트잇 등록
            </p>
            <h1 className="text-lg font-bold text-[#003876]">
              {currentStepInfo.title}
            </h1>
            <p className="text-xs text-stone-500">{currentStepInfo.subtitle}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#003876]/8 px-2.5 py-1 text-[11px] font-semibold text-[#003876]">
              <Sparkles className="h-3 w-3 text-[#C9A227]" />
              완료 시 +30P
            </span>
            {onCancelReRegister && (
              <button
                type="button"
                onClick={onCancelReRegister}
                className="text-[11px] font-semibold text-stone-400 underline hover:text-stone-600"
              >
                미리보기로 돌아가기
              </button>
            )}
          </div>
        </div>

        {/* 3단계 프로그레스 바 */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? "bg-[#003876]" : "bg-stone-200"
              }`}
            />
          ))}
        </div>
      </header>

      <div className="flex-1 space-y-5 px-5 py-5">
        {/* 비로그인 시 구글/학교 ID 로그인 안내 */}
        {!authenticated && (
          <div className="space-y-2 rounded-2xl border border-[#C9A227]/50 bg-[#FFFDF5] p-3.5">
            <p className="text-xs font-bold text-[#003876]">
              먼저 구글/학교 계정으로 로그인해 주세요
            </p>
            <p className="text-[11px] text-stone-600">
              로그인하면 내 계정과 포스트잇·유니 포인트가 자동으로 연동됩니다.
            </p>
            <GoogleLoginButton nextPath={`/${campus}/profile`} />
          </div>
        )}

        {/* 실시간 포스트잇 카드 프리뷰 */}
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
          avatarPreviewUrl={avatarPreviewUrl}
          hasVoice={Boolean(voiceFile)}
          voiceDuration={voiceDuration}
        />

        {/* 스텝별 입력 폼 */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.section
              key="step-1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              {/* 닉네임 */}
              <div>
                <label className="block text-xs font-bold text-stone-700">
                  닉네임 *
                </label>
                <input
                  type="text"
                  maxLength={14}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="ex) 송도 카리나, 인천시 송강"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#003876] focus:bg-white"
                />
              </div>

              {/* 성별 & 나이 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700">
                    성별 *
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {[
                      { value: "male", label: "남성" },
                      { value: "female", label: "여성" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setGender(opt.value as "male" | "female")
                        }
                        className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                          gender === opt.value
                            ? "border-[#003876] bg-[#003876] text-white"
                            : "border-stone-200 bg-stone-50/70 text-stone-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700">
                    나이 *
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={35}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="예) 22"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#003876] focus:bg-white"
                  />
                </div>
              </div>

              {/* 단과대학 (선택 시 포스트잇 색상 자동 연동) */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-stone-700">
                    단과대학 (인천대학교) *
                  </label>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: currentPalette.bg,
                      color: currentPalette.text,
                    }}
                  >
                    {currentPalette.label} 포스트잇
                  </span>
                </div>
                <select
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#003876] focus:bg-white"
                >
                  {INU_COLLEGES.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-stone-400">
                  단과대학에 따라 캠퍼스 게시판의 포스트잇 색상이 자동으로 결정됩니다.
                </p>
              </div>

              {/* 학과 & 학번 */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-stone-700">
                    학과 *
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="예) 컴퓨터공학부"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#003876] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700">
                    학번 *
                  </label>
                  <select
                    value={studentYear}
                    onChange={(e) => setStudentYear(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/70 px-2.5 py-2.5 text-sm outline-none focus:border-[#003876] focus:bg-white"
                  >
                    {STUDENT_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              {/* 단과대학별 자동 지정 포스트잇 컬러 안내 */}
              <div
                className="rounded-xl border p-3"
                style={{
                  backgroundColor: currentPalette.bg,
                  borderColor: currentPalette.border,
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-extrabold"
                    style={{ color: currentPalette.text }}
                  >
                    {college} 전용 컬러 · {currentPalette.label}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: currentPalette.badgeBg,
                      color: currentPalette.text,
                    }}
                  >
                    대학별 자동 지정
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-stone-700">
                  {currentPalette.collegesLabel}
                </p>
              </div>

              {/* 취향 태그 최대 3개 (상위 카테고리 + 직접 입력) */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    취향 태그 (최대 3개 · 직접 입력 가능) *
                  </label>
                  <span className="text-[11px] font-semibold text-[#003876]">
                    {tags.length} / 3
                  </span>
                </div>

                {/* 선택된 태그 표시 (직접 입력한 태그 포함) */}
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

                {/* 직접 취향 태그 입력창 */}
                <div className="mt-2.5 flex gap-1.5">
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

                {/* 추천 상위 카테고리 태그 */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {PERSONALITY_TAGS.map((tag) => {
                    const isSelected = tags.includes(tag);
                    const disabled = !isSelected && tags.length >= 3;
                    return (
                      <button
                        key={tag}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleTag(tag)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          isSelected
                            ? "bg-[#003876]/15 text-[#003876] ring-1 ring-[#003876]"
                            : "bg-stone-100 text-stone-600 hover:bg-stone-200 disabled:opacity-40"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 한 줄 소개 (성격·키·학점·동아리 가이드 포함, 최대 35자) */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    한 줄 소개 (성격·특징, 최대 35자) *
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

              {/* 3문답 입력 */}
              <div className="space-y-3 border-t border-stone-100 pt-3">
                <p className="text-xs font-bold text-[#003876]">
                  나를 알려주는 3문답 *
                </p>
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
            </motion.section>
          )}

          {step === 3 && (
            <motion.section
              key="step-3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* 프로필 사진 1장 업로드 */}
              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#003876]">
                    프로필 사진 (1장)
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    안심 블러 보호
                  </span>
                </div>

                <p className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-[#003876]/5 px-3 py-2 text-xs font-medium text-[#003876]">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#C9A227]" />
                  <span>매칭 후 대화 전까지는 블러 처리됩니다</span>
                </p>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />

                <div className="mt-4 flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
                    {avatarPreviewUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={avatarPreviewUrl}
                          alt="업로드된 프로필 사진"
                          className="h-full w-full scale-110 object-cover blur-[5px]"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                          <Lock className="h-4 w-4 text-white" />
                        </div>
                      </>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-stone-400">
                        <Camera className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#003876] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#002855]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {avatarPreviewUrl ? "사진 다시 선택" : "프로필 사진 올리기"}
                    </button>
                    <p className="mt-1.5 text-[11px] text-stone-400">
                      JPG, PNG, WEBP · 최대 5MB
                    </p>
                  </div>
                </div>
              </div>

              {/* 10초 음성 자기소개 녹음기 */}
              <VoiceRecorder
                audioUrl={voicePreviewUrl}
                durationSec={voiceDuration}
                onChange={(file, previewUrl, duration) => {
                  setVoiceFile(file);
                  setVoicePreviewUrl(previewUrl);
                  setVoiceDuration(duration);
                }}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* 에러 메시지 */}
        {errorMsg && (
          <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">
            {errorMsg}
          </p>
        )}

        {/* 하단 이전/다음/완료 버튼 */}
        <div className="flex items-center gap-2.5 pt-1 pb-4">
          {step > 1 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setErrorMsg(null);
                setStep((prev) => (prev - 1) as 1 | 2 | 3);
              }}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <ArrowLeft className="h-4 w-4" />
              이전
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#003876] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#002855]"
            >
              다음 단계
              <ArrowRight className="h-4 w-4 text-[#C9A227]" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#003876] py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#002855] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  포스트잇 붙이는 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#C9A227]" />
                  포스트잇 등록하고 유니 30P 받기
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
