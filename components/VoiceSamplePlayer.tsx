"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Pause, Volume2 } from "lucide-react";

const SAMPLE_DURATION_SEC = 10;

interface VoiceSamplePlayerProps {
  voiceUrl?: string | null;
  voiceScript?: string | null;
  baseToneHz?: number;
  compact?: boolean;
}

const EQ_BARS = [0.45, 0.9, 0.6, 1.0, 0.5, 0.85, 0.4, 0.75, 0.55];

export default function VoiceSamplePlayer({
  voiceUrl,
  voiceScript,
  baseToneHz = 261.63,
  compact = false,
}: VoiceSamplePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const oscNodesRef = useRef<OscillatorNode[]>([]);

  const isRealAudio =
    Boolean(voiceUrl) &&
    !voiceUrl!.startsWith("sample://") &&
    (voiceUrl!.startsWith("http") || voiceUrl!.startsWith("/"));

  const stopAll = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    oscNodesRef.current.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // 이미 정지된 노드 무시
      }
    });
    oscNodesRef.current = [];

    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    setIsPlaying(false);
    setElapsedSec(0);
  };

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, []);

  const startWebAudioFallback = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.4);
      masterGain.gain.setValueAtTime(0.06, ctx.currentTime + SAMPLE_DURATION_SEC - 0.8);
      masterGain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + SAMPLE_DURATION_SEC
      );
      masterGain.connect(ctx.destination);

      // 부드러운 3화음(루트, 장3도, 완전5도) Lo-fi 패드 톤 생성
      const ratios = [1, 1.25, 1.5];
      const nodes: OscillatorNode[] = [];

      ratios.forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(baseToneHz * ratio, ctx.currentTime);
        noteGain.gain.setValueAtTime(idx === 0 ? 0.55 : 0.22, ctx.currentTime);

        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + SAMPLE_DURATION_SEC);
        nodes.push(osc);
      });

      oscNodesRef.current = nodes;
    } catch {
      // Web Audio가 차단된 환경에서도 타이머와 자막 UI는 정상 동작
    }

    startTimeRef.current = Date.now();
    setIsPlaying(true);
    setElapsedSec(0);

    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      if (elapsed >= SAMPLE_DURATION_SEC) {
        stopAll();
      } else {
        setElapsedSec(elapsed);
      }
    }, 80);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopAll();
      return;
    }

    if (isRealAudio && audioRef.current) {
      try {
        await audioRef.current.play();
        startTimeRef.current = Date.now();
        setIsPlaying(true);
        timerRef.current = setInterval(() => {
          if (audioRef.current) {
            setElapsedSec(
              Math.min(SAMPLE_DURATION_SEC, audioRef.current.currentTime)
            );
          }
        }, 80);
        return;
      } catch {
        // 실제 오디오 재생 실패 시 부드러운 Web Audio 폴백으로 전환
      }
    }

    startWebAudioFallback();
  };

  const progressPct = Math.min(100, (elapsedSec / SAMPLE_DURATION_SEC) * 100);

  return (
    <div
      className={`rounded-2xl border border-[#003876]/15 bg-white/90 ${
        compact ? "p-3" : "p-4"
      } shadow-2xs`}
    >
      {isRealAudio && (
        <audio
          ref={audioRef}
          src={voiceUrl!}
          onEnded={stopAll}
          className="hidden"
        />
      )}

      <div className="flex items-center gap-3">
        {/* 재생/정지 버튼 */}
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? "음성 정지" : "10초 음성 듣기"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm transition active:scale-95 ${
            isPlaying
              ? "bg-[#C9A227] text-white"
              : "bg-[#003876] text-white hover:bg-[#002855]"
          }`}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 translate-x-0.5 fill-current" />
          )}
        </button>

        {/* 이퀄라이저 사운드 바 + 10초 타이머 */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#003876]">
              <Volume2 className="h-3.5 w-3.5 text-[#C9A227]" />
              {isPlaying ? "10초 음성 재생 중" : "10초 음성 듣기"}
            </span>
            <span className="text-[11px] font-bold tabular-nums text-stone-500">
              {elapsedSec.toFixed(1)}s / {SAMPLE_DURATION_SEC.toFixed(1)}s
            </span>
          </div>

          {/* 애니메이션 이퀄라이저 바 */}
          <div className="mt-2 flex h-5 items-end gap-1">
            {EQ_BARS.map((heightRatio, idx) => (
              <motion.span
                key={idx}
                className="w-1.5 rounded-full"
                style={{
                  backgroundColor: isPlaying ? "#003876" : "#D6D3D1",
                }}
                animate={
                  isPlaying
                    ? {
                        height: [
                          `${Math.max(25, heightRatio * 40)}%`,
                          `${Math.min(100, heightRatio * 100)}%`,
                          `${Math.max(20, heightRatio * 35)}%`,
                        ],
                      }
                    : { height: `${Math.max(25, heightRatio * 45)}%` }
                }
                transition={
                  isPlaying
                    ? {
                        duration: 0.55 + (idx % 3) * 0.14,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: idx * 0.05,
                      }
                    : { duration: 0.2 }
                }
              />
            ))}

            {/* 진행 바 */}
            <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-[#C9A227] transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 음성 자막 (스크립트) */}
      {voiceScript && (
        <div className="mt-3 rounded-xl bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-stone-700">
          <span className="mr-1.5 inline-block rounded bg-[#003876]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#003876]">
            자막
          </span>
          “{voiceScript}”
        </div>
      )}
    </div>
  );
}
