"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Play, Pause, RotateCcw, Upload, Volume2 } from "lucide-react";

const MAX_DURATION_SEC = 10;

interface VoiceRecorderProps {
  audioUrl: string | null;
  durationSec: number | null;
  onChange: (
    file: File | null,
    previewUrl: string | null,
    duration: number | null
  ) => void;
}

function getSupportedMimeType(): { mimeType: string; ext: string } {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return { mimeType: "audio/webm", ext: "webm" };
  }

  const candidates = [
    { mimeType: "audio/webm;codecs=opus", ext: "webm" },
    { mimeType: "audio/webm", ext: "webm" },
    { mimeType: "audio/mp4", ext: "m4a" },
    { mimeType: "audio/aac", ext: "aac" },
  ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }

  return { mimeType: "", ext: "webm" };
}

export default function VoiceRecorder({
  audioUrl,
  durationSec,
  onChange,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [remainingMs, setRemainingMs] = useState(MAX_DURATION_SEC * 1000);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setError(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      onChange(null, null, null);
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "현재 브라우저에서 마이크 녹음을 지원하지 않습니다. 아래 오디오 파일 업로드를 이용해 주세요."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const { mimeType, ext } = getSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setRemainingMs(MAX_DURATION_SEC * 1000);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const elapsedSec = Math.min(
          MAX_DURATION_SEC,
          Math.max(0.5, (Date.now() - startTimeRef.current) / 1000)
        );
        const finalType = mimeType || recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalType });
        const file = new File([blob], `voice-intro-${Date.now()}.${ext}`, {
          type: finalType,
        });
        const previewUrl = URL.createObjectURL(blob);

        stopTracks();
        onChange(file, previewUrl, Number(elapsedSec.toFixed(1)));
      };

      recorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        const left = Math.max(0, MAX_DURATION_SEC * 1000 - elapsed);
        setRemainingMs(left);

        if (left <= 0) {
          stopRecording();
        }
      }, 50);
    } catch {
      stopTracks();
      setError(
        "마이크 권한이 거부되었거나 마이크를 찾을 수 없습니다. 아래 오디오 파일 업로드를 이용해 주세요."
      );
    }
  };

  const handleReset = () => {
    setError(null);
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setRemainingMs(MAX_DURATION_SEC * 1000);
    onChange(null, null, null);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const validExt = /\.(mp3|m4a|wav)$/i.test(file.name);
    if (!validExt && !file.type.startsWith("audio/")) {
      setError(".mp3, .m4a, .wav 형식의 오디오 파일만 업로드할 수 있습니다.");
      return;
    }

    const tempUrl = URL.createObjectURL(file);
    const audio = new Audio(tempUrl);

    audio.onloadedmetadata = () => {
      if (audio.duration > MAX_DURATION_SEC + 0.5) {
        URL.revokeObjectURL(tempUrl);
        setError("오디오 파일은 10초 이내로 업로드해 주세요.");
        return;
      }

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      onChange(file, tempUrl, Number(audio.duration.toFixed(1)));
    };

    audio.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      setError("오디오 파일을 읽을 수 없습니다. 다른 파일을 선택해 주세요.");
    };
  };

  // 원형 프로그레스 계산
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const progress = isRecording
    ? (MAX_DURATION_SEC * 1000 - remainingMs) / (MAX_DURATION_SEC * 1000)
    : audioUrl
      ? 1
      : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-[#003876]">
            10초 음성 자기소개
          </p>
          <p className="mt-0.5 text-xs text-stone-500">
            목소리 톤과 분위기가 가장 큰 매력이 돼요
          </p>
        </div>
        <span className="rounded-full bg-[#003876]/8 px-2.5 py-1 text-[11px] font-semibold text-[#003876]">
          최대 10초
        </span>
      </div>

      {/* 중앙 원형 녹음기 UI */}
      <div className="my-5 flex flex-col items-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg
            className="absolute inset-0 h-full w-full -rotate-90"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#E7E5E4"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={isRecording ? "#EF4444" : "#003876"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-75 ease-linear"
            />
          </svg>

          {!audioUrl ? (
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              aria-label={isRecording ? "녹음 중지" : "녹음 시작"}
              className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full shadow-md transition active:scale-95 ${
                isRecording
                  ? "bg-red-500 text-white"
                  : "bg-[#003876] text-white hover:bg-[#002855]"
              }`}
            >
              {isRecording ? (
                <Square className="h-6 w-6 fill-current" />
              ) : (
                <Mic className="h-7 w-7" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "일시정지" : "미리듣기"}
              className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#C9A227] text-white shadow-md transition active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-6 w-6 fill-current" />
              ) : (
                <Play className="h-6 w-6 translate-x-0.5 fill-current" />
              )}
            </button>
          )}
        </div>

        {/* 카운트다운 / 녹음 상태 텍스트 */}
        <div className="mt-3 text-center">
          {isRecording ? (
            <p className="text-base font-bold tabular-nums text-red-500">
              {(remainingMs / 1000).toFixed(1)}초
            </p>
          ) : audioUrl ? (
            <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#003876]">
              <Volume2 className="h-4 w-4 text-[#C9A227]" />
              <span>
                녹음 완료 ({durationSec ? `${durationSec}초` : "10초 이내"})
              </span>
            </div>
          ) : (
            <p className="text-xs font-medium text-stone-500">
              버튼을 눌러 10.0초 음성 녹음을 시작하세요
            </p>
          )}
        </div>

        {/* 미리듣기 오디오 엘리먼트 & 재녹음 버튼 */}
        {audioUrl && (
          <div className="mt-3 flex items-center gap-2">
            <audio
              ref={audioRef}
              src={audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#003876] px-3.5 py-2 text-xs font-semibold text-white"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  일시정지
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  미리듣기
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              재녹음
            </button>
          </div>
        )}
      </div>

      {/* 마이크 없는 PC 환경 대체 업로드 */}
      <div className="border-t border-stone-100 pt-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.m4a,.wav,audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isRecording}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 bg-stone-50/70 py-2.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>오디오 파일 직접 업로드 (.mp3 / .m4a / .wav, 10초 이내)</span>
        </button>
      </div>

      {error && (
        <p className="mt-2.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
