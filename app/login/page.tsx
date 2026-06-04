import { Landmark } from "lucide-react";
import { loginAction } from "@/lib/actions";
import { Button, Input } from "@/components/ui";

type LoginSearchParams = Promise<{ error?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  const params = await searchParams;

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1fr_520px]">
      <section className="hidden border-r border-[#D9D9DF] bg-[#F7F7F8] p-12 lg:grid">
        <div className="grid h-full content-between">
          <div>
            <div className="flex items-center gap-3 text-lg font-semibold">
              <Landmark className="h-6 w-6 text-[#E4002B]" />
              高校社团管理系统
            </div>
            <h1 className="mt-16 max-w-xl text-5xl font-semibold leading-tight text-[#171717]">
              社团、活动、经费和审核集中管理。
            </h1>
          </div>
          <div className="grid grid-cols-3 border border-[#D9D9DF] bg-white text-sm">
            <div className="border-r border-[#D9D9DF] p-4">
              <div className="text-2xl font-semibold tabular-nums">01</div>
              <div className="mt-2 text-[#555]">数据看板</div>
            </div>
            <div className="border-r border-[#D9D9DF] p-4">
              <div className="text-2xl font-semibold tabular-nums">02</div>
              <div className="mt-2 text-[#555]">业务表格</div>
            </div>
            <div className="p-4">
              <div className="text-2xl font-semibold tabular-nums">03</div>
              <div className="mt-2 text-[#555]">智能助手</div>
            </div>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <div className="flex items-center gap-3 text-lg font-semibold">
              <Landmark className="h-6 w-6 text-[#E4002B]" />
              高校社团管理系统
            </div>
          </div>
          <h2 className="text-2xl font-semibold">登录后台</h2>
          <p className="mt-2 text-sm text-[#555]">种子账号：admin / admin123</p>
          {params.error ? (
            <div className="mt-4 rounded-[4px] border border-[#E4002B] bg-white p-3 text-sm text-[#E4002B]">
              用户名或密码错误，请确认数据库已经初始化。
            </div>
          ) : null}
          <form action={loginAction} className="mt-6 grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-medium">用户名</span>
              <Input name="username" defaultValue="admin" required />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-medium">密码</span>
              <Input name="password" type="password" defaultValue="admin123" required />
            </label>
            <Button type="submit" className="mt-2">
              登录
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
