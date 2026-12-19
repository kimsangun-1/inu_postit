"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  MessageCircle,
  ShoppingBag,
  User,
} from "lucide-react";
import {
  CHAT_UPDATED_EVENT,
  getTotalUnreadCount,
} from "@/lib/chat-storage";

const KNOWN_NON_CAMPUS_SEGMENTS = new Set(["auth", "api", "login", "onboarding"]);

function getCampusFromPathname(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && !KNOWN_NON_CAMPUS_SEGMENTS.has(segments[0])) {
    return segments[0];
  }
  return "inu";
}

export default function BottomNav() {
  const pathname = usePathname();
  const campus = getCampusFromPathname(pathname);
  const [unreadTotal, setUnreadTotal] = useState(0);

  useEffect(() => {
    const syncUnread = async () => {
      await Promise.resolve();
      setUnreadTotal(getTotalUnreadCount());
    };

    void syncUnread();

    const handleUpdate = () => {
      setUnreadTotal(getTotalUnreadCount());
    };

    window.addEventListener(CHAT_UPDATED_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(CHAT_UPDATED_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [pathname]);

  const navItems = [
    {
      label: "게시판",
      href: `/${campus}`,
      icon: LayoutGrid,
      isActive: pathname === `/${campus}` || pathname === "/",
      badge: 0,
    },
    {
      label: "채팅",
      href: `/${campus}/chats`,
      icon: MessageCircle,
      isActive: pathname.startsWith(`/${campus}/chats`),
      badge: unreadTotal,
    },
    {
      label: "상점",
      href: `/${campus}/shop`,
      icon: ShoppingBag,
      isActive: pathname.startsWith(`/${campus}/shop`),
      badge: 0,
    },
    {
      label: "마이페이지",
      href: `/${campus}/profile`,
      icon: User,
      isActive:
        pathname.startsWith(`/${campus}/profile`) ||
        pathname.startsWith(`/${campus}/my-postit`),
      badge: 0,
    },
  ];

  return (
    <nav
      aria-label="하단 내비게이션"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-stone-200/80 bg-[#FAF8F5]/95 backdrop-blur-md"
    >
      <ul className="grid grid-cols-4 px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`group flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
                  item.isActive
                    ? "text-[#003876]"
                    : "text-stone-400 hover:text-stone-600"
                }`}
              >
                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    item.isActive
                      ? "bg-[#003876]/10"
                      : "group-hover:bg-stone-200/50"
                  }`}
                >
                  <Icon
                    className={`h-[19px] w-[19px] transition-transform ${
                      item.isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                    }`}
                  />
                  {item.badge > 0 && (
                    <span
                      aria-label={`안 읽은 채팅 ${item.badge}개`}
                      className="absolute -top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-none text-white shadow-xs ring-2 ring-[#FAF8F5]"
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[11px] leading-none ${
                    item.isActive ? "font-bold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
