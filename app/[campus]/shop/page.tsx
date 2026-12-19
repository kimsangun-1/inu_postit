"use client";

import { use, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Coins,
  CreditCard,
  History,
  Loader2,
  Sparkles,
} from "lucide-react";

interface ShopPageProps {
  params: Promise<{ campus: string }>;
}

interface PointTransaction {
  id: string;
  amount: number;
  type: string;
  description: string;
  created_at: string;
}

interface ShopPack {
  id: "starter_30" | "campus_100" | "semester_pass";
  name: string;
  pointsLabel: string;
  priceLabel: string;
  badge?: string;
  comingSoon?: boolean;
  desc: string;
}

const SHOP_PACKS: ShopPack[] = [
  {
    id: "starter_30",
    name: "스타터 팩",
    pointsLabel: "30P",
    priceLabel: "1,900원",
    desc: "추가 호감 보내기 3회 또는 랜덤 뽑기 6회",
  },
  {
    id: "campus_100",
    name: "캠퍼스 인기 팩",
    pointsLabel: "100P",
    priceLabel: "4,900원",
    badge: "BEST",
    desc: "가장 인기 있는 가성비 팩 · 추가 호감 10회",
  },
  {
    id: "semester_pass",
    name: "학기 무제한 패스 미리보기",
    pointsLabel: "무제한",
    priceLabel: "준비중",
    comingSoon: true,
    desc: "한 학기 동안 호감·랜덤 뽑기 무제한 (PG 연동 예정)",
  },
];

const INITIAL_DEMO_TRANSACTIONS: PointTransaction[] = [
  {
    id: "welcome-demo",
    amount: 30,
    type: "welcome_bonus",
    description: "INU 포스트잇 소개팅 가입 환영 유니 포인트",
    created_at: new Date().toISOString(),
  },
];

export default function UniPointShopPage({ params }: ShopPageProps) {
  use(params);

  const [balance, setBalance] = useState(30);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<PointTransaction[]>(
    INITIAL_DEMO_TRANSACTIONS
  );
  const [pendingPack, setPendingPack] = useState<ShopPack | null>(null);
  const [charging, setCharging] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadMe = async () => {
      try {
        const res = await fetch("/api/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data.authenticated) {
          setAccountEmail(data.user?.email ?? null);
          if (typeof data.wallet?.balance === "number") {
            setBalance(data.wallet.balance);
          }
          if (Array.isArray(data.transactions) && data.transactions.length > 0) {
            setTransactions(data.transactions);
          }
        }
      } catch {
        // 데모 기본값 유지
      }
    };
    void loadMe();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleConfirmCharge = async () => {
    if (!pendingPack || pendingPack.comingSoon || charging) return;
    setCharging(true);

    try {
      const res = await fetch("/api/points/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId: pendingPack.id,
          demoCurrentBalance: balance,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "충전에 실패했습니다.");
      }

      setBalance(data.balance);
      if (data.transaction) {
        setTransactions((prev) => [data.transaction, ...prev]);
      }
      showToast(
        `${pendingPack.name} (${pendingPack.pointsLabel}) 유니 포인트 가상 충전이 완료되었습니다!`
      );
      setPendingPack(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "충전 중 오류가 발생했습니다."
      );
    } finally {
      setCharging(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col bg-[#FAF8F5]">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 bg-[#003876] px-5 pt-5 pb-6 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C9A227] uppercase">
              UNI POINT SHOP
            </p>
            <h1 className="text-lg font-bold tracking-tight">유니 포인트 상점</h1>
          </div>
          {accountEmail && (
            <span className="max-w-[160px] truncate rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-[#FFF3B0]">
              {accountEmail}
            </span>
          )}
        </div>

        {/* 보유 유니 포인트 카드 */}
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/12 px-4 py-3.5 backdrop-blur-xs">
          <div>
            <p className="text-[11px] font-medium text-slate-200">
              현재 보유 유니 포인트
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-2xl font-extrabold text-white">
              <Coins className="h-5 w-5 text-[#C9A227]" />
              {balance.toLocaleString()}P
            </p>
          </div>
          <span className="rounded-xl border border-[#C9A227]/50 bg-[#C9A227]/20 px-3 py-1.5 text-[11px] font-bold text-[#FFF3B0]">
            매일 무료 1회 제공
          </span>
        </div>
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
        {/* 유니 포인트 충전 상품 3종 */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#003876]">
              <CreditCard className="h-4 w-4 text-[#C9A227]" />
              유니 포인트 충전
            </h2>
            <span className="text-[10px] font-semibold text-stone-400">
              토스페이먼츠 / 포트원 연동 준비형
            </span>
          </div>

          <div className="space-y-2.5">
            {SHOP_PACKS.map((pack) => (
              <div
                key={pack.id}
                className={`relative rounded-2xl border p-4 shadow-2xs transition ${
                  pack.badge === "BEST"
                    ? "border-[#C9A227] bg-[#FFFDF5]"
                    : pack.comingSoon
                      ? "border-stone-200 bg-stone-100/80 opacity-75"
                      : "border-stone-200 bg-white"
                }`}
              >
                {pack.badge && (
                  <span className="absolute -top-2.5 right-4 inline-flex items-center gap-0.5 rounded-full bg-[#C9A227] px-2.5 py-0.5 text-[10px] font-extrabold text-[#003876] shadow-2xs">
                    <Sparkles className="h-2.5 w-2.5" />
                    {pack.badge}
                  </span>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-stone-900">
                        {pack.name}
                      </h3>
                      <span className="rounded-md bg-[#003876]/10 px-2 py-0.5 text-[11px] font-bold text-[#003876]">
                        {pack.pointsLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">{pack.desc}</p>
                  </div>

                  <button
                    type="button"
                    disabled={pack.comingSoon}
                    onClick={() => setPendingPack(pack)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      pack.comingSoon
                        ? "cursor-not-allowed bg-stone-200 text-stone-500"
                        : "bg-[#003876] text-white hover:bg-[#002855] active:scale-95"
                    }`}
                  >
                    {pack.priceLabel}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 유니 포인트 거래 내역 */}
        <section className="space-y-3 pb-4">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#003876]">
            <History className="h-4 w-4 text-[#C9A227]" />
            유니 포인트 거래 내역
          </h2>

          <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white shadow-2xs">
            {transactions.map((tx) => {
              const isPlus = tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-stone-800">
                      {tx.description}
                    </p>
                    <p className="mt-0.5 text-[10px] text-stone-400">
                      {new Date(tx.created_at).toLocaleDateString("ko-KR")}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-extrabold ${
                      isPlus
                        ? "text-emerald-600"
                        : tx.amount < 0
                          ? "text-rose-600"
                          : "text-stone-500"
                    }`}
                  >
                    {isPlus ? `+${tx.amount}P` : `${tx.amount}P`}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 가상 충전 확인 모달 */}
      <AnimatePresence>
        {pendingPack && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-5"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !charging && setPendingPack(null)}
              className="absolute inset-0 bg-[#061A33]/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="relative z-10 w-full max-w-[340px] rounded-3xl bg-white p-5 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3B0] text-[#003876]">
                <Coins className="h-6 w-6" />
              </div>
              <h3 className="text-base font-extrabold text-[#003876]">
                과제 시연용 가상 충전 모드입니다
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                실제 결제가 진행되지 않으며, 확인을 누르면{" "}
                <strong>
                  {pendingPack.name} ({pendingPack.pointsLabel})
                </strong>{" "}
                유니 포인트가 즉시 적립되고 원장에 기록됩니다.
              </p>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  disabled={charging}
                  onClick={() => setPendingPack(null)}
                  className="flex-1 rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-600"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={charging}
                  onClick={handleConfirmCharge}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#003876] py-2.5 text-xs font-bold text-white"
                >
                  {charging ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      충전 중...
                    </>
                  ) : (
                    "유니 포인트 충전"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
