import React, { Suspense } from "react";
import { Sparkles } from "lucide-react";
import BottomNav from "@/components/BottomNav";

interface MobileFrameProps {
  children: React.ReactNode;
}

export default function MobileFrame({ children }: MobileFrameProps) {
  return (
    <div className="relative min-h-dvh w-full bg-gradient-to-br from-[#061A33] via-[#0B2545] to-[#133C6D] selection:bg-[#FFF3B0] selection:text-[#0B2545]">
      {/* 데스크톱 배경 은은한 빛 효과 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden hidden lg:block"
      >
        <div className="absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-[#1D4ED8]/15 blur-3xl" />
        <div className="absolute -right-24 bottom-1/4 h-96 w-96 rounded-full bg-[#FFF3B0]/10 blur-3xl" />
      </div>

      {/* 데스크톱 좌측 서비스 소개 배지 (모바일 컨테이너 중앙 정렬 유지) */}
      <aside className="pointer-events-none fixed left-8 top-1/2 hidden -translate-y-1/2 xl:left-16 lg:flex flex-col gap-4 max-w-[280px] z-10">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#FFF3B0] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" />
          <span>INCHEON NATIONAL UNIV.</span>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 border-[#C9A227] bg-white shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mascot-postit.jpg"
                alt="포스트잇을 든 인천대 횃불이"
                className="h-full w-full object-cover"
              />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              INU 포스트잇 소개팅
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            인천대 캠퍼스 게시판에 내 포스트잇을 붙이고, 마음이 통하는 학우와
            설레는 1:1 대화를 시작해 보세요.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 backdrop-blur-sm">
            #인천대인증
          </span>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 backdrop-blur-sm">
            #캠퍼스게시판
          </span>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 backdrop-blur-sm">
            #포스트잇매칭
          </span>
        </div>
      </aside>

      {/* 중앙 정렬된 모바일 퍼스트 컨테이너 */}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#FAF8F5] shadow-2xl">
        <main className="flex-1 pb-20">{children}</main>
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      </div>
    </div>
  );
}
