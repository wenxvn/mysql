"use client";

import {
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  ClipboardCheck,
  Home,
  Landmark,
  LogOut,
  Megaphone,
  School,
  Users,
  UserSquare2,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/lib/actions";
import { Button } from "@/components/ui";
import { getRoleLabel } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "数据看板", icon: Home },
  { href: "/students", label: "学生管理", icon: UserSquare2 },
  { href: "/clubs", label: "社团管理", icon: School },
  { href: "/members", label: "成员管理", icon: Users },
  { href: "/applications", label: "申请审核", icon: ClipboardCheck },
  { href: "/activities", label: "活动管理", icon: CalendarDays },
  { href: "/registrations", label: "报名管理", icon: Bell },
  { href: "/funds", label: "经费管理", icon: WalletCards },
  { href: "/announcements", label: "公告管理", icon: Megaphone },
  { href: "/reports", label: "统计分析", icon: BarChart3 },
  { href: "/assistant", label: "智能助手", icon: Bot },
];

function LogoutButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending} aria-busy={pending}>
      <LogOut className="h-4 w-4" />
      {pending ? "退出中..." : "退出"}
    </Button>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; role: string; username: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const roleLabel = getRoleLabel(user.role);

  return (
    <div className="min-h-screen bg-[#F7F7F8] bg-[linear-gradient(90deg,#D9D9DF_1px,transparent_1px),linear-gradient(#D9D9DF_1px,transparent_1px)] bg-[length:64px_64px] text-[#171717]">
      <aside className="fixed inset-y-0 left-0 hidden w-[272px] border-r border-[#171717] bg-white lg:flex lg:flex-col">
        <div className="border-b border-[#D9D9DF] px-5 py-5">
          <div className="grid grid-cols-[1fr_48px] items-start gap-3">
            <div>
              <div className="text-xl font-semibold">高校社团管理系统</div>
              <div className="mt-2 text-xs tabular-nums text-[#666]">2400160414 / 韩啸</div>
            </div>
            <div className="border border-[#E4002B] px-2 py-1 text-center text-sm font-semibold text-[#E4002B]">DB</div>
          </div>
        </div>
        <nav className="grid gap-1 border-b border-[#D9D9DF] p-3">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "grid h-10 grid-cols-[24px_1fr_28px] items-center gap-2 rounded-[4px] px-3 text-sm transition-colors",
                  active ? "bg-[#171717] text-white" : "text-[#333] hover:bg-[#F7F7F8]",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                <span className="text-right text-xs tabular-nums opacity-70">{String(index + 1).padStart(2, "0")}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-[#D9D9DF] p-4 text-xs leading-6 text-[#666]">
          <div>MySQL: campus_club_system</div>
          <div>Prisma ORM / App Router</div>
        </div>
      </aside>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-4 border-b border-[#D9D9DF] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Landmark className="h-5 w-5 text-[#E4002B]" />
            <span className="text-sm font-medium">本地后台 · localhost</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex h-7 items-center rounded-[4px] border border-[#D9D9DF] bg-[#F7F7F8] px-2 text-xs font-medium text-[#333]">
              {roleLabel}
            </span>
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium">{user.name}</div>
              <div className="text-xs text-[#666]">{user.username}</div>
            </div>
            <form action={logoutAction}>
              <LogoutButton />
            </form>
          </div>
        </header>

        <div className="border-b border-[#D9D9DF] bg-white px-4 py-3 lg:hidden">
          <nav className="flex gap-2 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-2 rounded-[4px] border px-3 text-sm",
                    active ? "border-[#171717] bg-[#171717] text-white" : "border-[#D9D9DF] bg-white",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <main>{children}</main>
      </div>
    </div>
  );
}
