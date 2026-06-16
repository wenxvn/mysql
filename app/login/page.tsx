import Image from "next/image";
import { redirect } from "next/navigation";
import { Landmark, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/app/login/login-form";

type LoginSearchParams = Promise<{ error?: string }>;

const featureTiles = [
  { icon: UsersRound, index: "01", label: "社团档案" },
  { icon: Sparkles, index: "02", label: "活动审核" },
  { icon: ShieldCheck, index: "03", label: "经费流程" },
];

const demoAccounts = [
  { role: "管理员", username: "admin", password: "admin123" },
  { role: "教师/审核账号", username: "teacher", password: "teacher123" },
];

export default async function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-[#F4F6F8] text-[#171717] lg:grid lg:grid-cols-[minmax(0,1fr)_500px]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#101820] lg:block">
        <Image
          src="/login-campus-hero.png"
          alt="校园社团活动场景"
          fill
          priority
          sizes="calc(100vw - 500px)"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,24,32,0.24),rgba(16,24,32,0.02)_48%,rgba(16,24,32,0.16))]" />
        <div className="absolute inset-x-0 bottom-0 h-[48%] bg-[linear-gradient(0deg,rgba(244,246,248,0.82),rgba(244,246,248,0.42)_58%,rgba(244,246,248,0))]" />

        <div className="absolute left-10 right-10 top-10 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-lg font-semibold text-[#171717]">
            <span className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-white/70 bg-white/85 shadow-sm backdrop-blur">
              <Landmark className="h-5 w-5 text-[#E4002B]" />
            </span>
            高校社团管理系统
          </div>
          <div className="rounded-[6px] border border-white/70 bg-white/75 px-3 py-2 text-xs font-medium text-[#555] shadow-sm backdrop-blur">
            Campus Club
          </div>
        </div>

        <div className="absolute bottom-10 left-10 right-10">
          <div className="mb-6 max-w-2xl">
            <p className="text-sm font-medium text-[#E4002B]">统一后台</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight text-[#171717] 2xl:text-5xl">
              <span className="block">社团、活动、经费和审核</span>
              <span className="block">集中管理。</span>
            </h1>
          </div>

          <div className="grid grid-cols-3 overflow-hidden rounded-[6px] border border-white/80 bg-white/86 text-sm shadow-[0_18px_55px_rgba(23,23,23,0.12)] backdrop-blur">
            {featureTiles.map(({ icon: Icon, index, label }) => (
              <div key={index} className="grid min-h-28 grid-rows-[auto_1fr] border-r border-[#D9D9DF] p-4 last:border-r-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-semibold tabular-nums">{index}</span>
                  <Icon className="h-4 w-4 text-[#E4002B]" />
                </div>
                <span className="self-end text-[#555]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-white px-5 py-10 lg:bg-[#F9FAFB]">
        <div className="w-full max-w-[380px]">
          <div className="mb-10 lg:hidden">
            <div className="flex items-center gap-3 text-lg font-semibold">
              <Landmark className="h-6 w-6 text-[#E4002B]" />
              高校社团管理系统
            </div>
          </div>

          <p className="text-sm font-medium text-[#E4002B]">后台入口</p>
          <h2 className="mt-3 text-3xl font-semibold">登录后台</h2>
          <div className="mt-5 rounded-[6px] border border-[#D9D9DF] bg-white p-4 text-sm shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="font-semibold">演示账号</span>
              <span className="text-xs text-[#777]">可直接登录</span>
            </div>
            <div className="grid gap-2">
              {demoAccounts.map((account) => (
                <div key={account.username} className="grid gap-2 rounded-[4px] border border-[#EFEFF2] bg-[#F7F7F8] p-3">
                  <div className="font-medium">{account.role}</div>
                  <div className="grid grid-cols-[52px_1fr] gap-x-2 gap-y-1 text-xs leading-5 text-[#555]">
                    <span>账号</span>
                    <span className="font-mono text-[#171717]">{account.username}</span>
                    <span>密码</span>
                    <span className="font-mono text-[#171717]">{account.password}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <LoginForm initialError={Boolean(params.error)} />
        </div>
      </section>
    </main>
  );
}
