import Link from "next/link";
import { ArrowRight, Clock, StickyNote } from "lucide-react";
import { INU_THEME } from "@/lib/campus";

interface CampusComingSoonProps {
  requestedSlug: string;
}

export default function CampusComingSoon({
  requestedSlug,
}: CampusComingSoonProps) {
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center px-6 py-12 text-center">
      {/* 포스트잇 일러스트 카드 */}
      <div className="relative mb-7 flex h-24 w-24 items-center justify-center">
        <div
          className="postit-shadow absolute inset-0 rotate-6 rounded-2xl border border-[#F3DF7A] bg-[#FFF3B0]"
          aria-hidden="true"
        />
        <div
          className="postit-shadow relative flex h-20 w-20 -rotate-3 items-center justify-center rounded-2xl text-white"
          style={{ backgroundColor: INU_THEME.primary }}
        >
          <Clock className="h-9 w-9" style={{ color: INU_THEME.accent }} />
        </div>
      </div>

      {/* 요청된 슬러그 뱃지 */}
      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-500 shadow-2xs">
        <StickyNote className="h-3.5 w-3.5 text-[#003876]" />
        /{requestedSlug}
      </span>

      <h1 className="text-lg font-bold tracking-tight text-[#003876]">
        오픈 준비 중인 캠퍼스예요
      </h1>

      <p className="mt-2.5 max-w-[290px] text-sm leading-relaxed text-stone-600">
        해당 캠퍼스 게시판은 아직 오픈 준비 중입니다. 현재 INU 캠퍼스에서 먼저
        만나보세요!
      </p>

      <Link
        href="/inu"
        className="mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-md transition active:scale-[0.98]"
        style={{ backgroundColor: INU_THEME.primary }}
      >
        <span>INU 캠퍼스로 이동하기</span>
        <ArrowRight className="h-4 w-4" style={{ color: INU_THEME.accent }} />
      </Link>
    </div>
  );
}
