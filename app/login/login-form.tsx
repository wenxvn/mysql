"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction, type LoginActionState } from "@/lib/actions";
import { Button, Input } from "@/components/ui";

const defaultState: LoginActionState = {
  success: false,
  message: null,
};

const queryErrorState: LoginActionState = {
  success: false,
  message: "用户名或密码错误，请确认数据库已初始化。",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="mt-3 h-11" disabled={pending} aria-busy={pending}>
      {pending ? "登录中..." : "登录"}
    </Button>
  );
}

export function LoginForm({ initialError }: { initialError: boolean }) {
  const [state, formAction] = useActionState(loginAction, initialError ? queryErrorState : defaultState);

  return (
    <>
      {state.message ? (
        <div className="mt-5 rounded-[6px] border border-[#E4002B] bg-[#FFF5F7] p-3 text-sm text-[#9F001E]">
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="mt-7 grid gap-4">
        <label className="grid gap-2" htmlFor="username">
          <span className="text-sm font-medium">用户名</span>
          <Input id="username" name="username" defaultValue="admin" autoComplete="username" required />
        </label>
        <label className="grid gap-2" htmlFor="password">
          <span className="text-sm font-medium">密码</span>
          <Input
            id="password"
            name="password"
            type="password"
            defaultValue="admin123"
            autoComplete="current-password"
            required
          />
        </label>
        <SubmitButton />
      </form>
    </>
  );
}
