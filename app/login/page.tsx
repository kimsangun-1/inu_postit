import Link from "next/link";
import { Sparkles } from "lucide-react";
import GoogleLoginButton from "@/components/GoogleLoginButton";

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center bg-[#FAF8F5] px-6 py-10 text-center">
      {/* 포스트잇을 든 횃불이 마스코트 */}
      <div className="relative mb-6 flex h-28 w-28 items-center justify-center">
        <div className="postit-shadow absolute inset-0 rotate-6 rounded-3xl border border-[#F3DF7A] bg-[#FFF3B0]" />
        <div className="postit-shadow relative h-24 w-24 overflow-hidden rounded-3xl border-2 border-[#003876] bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mascot-postit.jpg"
            alt="포스트잇을 든 인천대 횃불이"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <span className="inline-flex items-center gap-1 rounded-full bg-[#003876]/10 px-3 py-1 text-[11px] font-bold text-[#003876]">
        <Sparkles className="h-3 w-3 text-[#C9A227]" />
        인천대학교 캠퍼스 소개팅
      </span>

      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#003876]">
        INU 포스트잇 소개팅
      </h1>
      <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-stone-600">
        구글 계정으로 간편하게 로그인하고,
        <br />
        나만의 포스트잇과 10초 음성 자기소개를 붙여보세요!
      </p>

      <div className="mt-8 w-full max-w-[320px] space-y-3">
        <GoogleLoginButton nextPath="/inu" />

        <Link
          href="/inu"
          className="block w-full rounded-2xl py-2.5 text-xs font-semibold text-stone-500 transition hover:text-[#003876]"
        >
          로그인 없이 게시판 먼저 둘러보기 →
        </Link>
      </div>
    </div>
  );
}
