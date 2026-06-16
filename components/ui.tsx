"use client";

import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as LabelPrimitive from "@radix-ui/react-label";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, Download, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentPropsWithoutRef, ElementRef, FormEvent, ReactNode } from "react";
import { forwardRef, useState } from "react";
import { cn } from "@/lib/utils";

type FormActionResult = {
  ok?: boolean;
  message?: string;
};

const buttonVariants = cva(
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[4px] border border-transparent px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4002B] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#171717] text-white hover:bg-[#2f2f2f]",
        outline: "border-[#D9D9DF] bg-white text-[#171717] hover:bg-[#F7F7F8]",
        ghost: "bg-transparent text-[#171717] hover:bg-[#F7F7F8]",
        destructive: "bg-[#E4002B] text-white hover:bg-[#b90022]",
        accent: "border-[#E4002B] bg-[#E4002B] text-white hover:bg-[#b90022]",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-xs",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ComponentPropsWithoutRef<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export const Input = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<"input">>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-[4px] border border-[#D9D9DF] bg-white px-3 text-sm outline-none transition-colors placeholder:text-[#777] focus:border-[#171717] focus:ring-2 focus:ring-[#E4002B]/20",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full rounded-[4px] border border-[#D9D9DF] bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-[#777] focus:border-[#171717] focus:ring-2 focus:ring-[#E4002B]/20",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, ComponentPropsWithoutRef<"select">>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-10 w-full rounded-[4px] border border-[#D9D9DF] bg-white px-3 text-sm outline-none transition-colors focus:border-[#171717] focus:ring-2 focus:ring-[#E4002B]/20",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";

export const Label = forwardRef<ElementRef<typeof LabelPrimitive.Root>, ComponentPropsWithoutRef<typeof LabelPrimitive.Root>>(
  ({ className, ...props }, ref) => (
    <LabelPrimitive.Root ref={ref} className={cn("text-sm font-medium text-[#171717]", className)} {...props} />
  ),
);
Label.displayName = LabelPrimitive.Root.displayName;

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2", className)}>
      <span className="text-sm font-medium text-[#171717]">{label}</span>
      {children}
    </label>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-[4px] border px-2 text-xs font-medium",
        tone === "accent" && "border-[#E4002B] bg-[#E4002B] text-white",
        tone === "dark" && "border-[#171717] bg-[#171717] text-white",
        tone === "neutral" && "border-[#D9D9DF] bg-[#F7F7F8] text-[#171717]",
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="grid min-h-32 grid-rows-[auto_1fr_auto] rounded-[4px] border border-[#D9D9DF] bg-white">
      <div className="flex items-center justify-between gap-3">
        <p className="px-4 pt-4 text-sm text-[#555]">{label}</p>
        {icon ? <div className="mr-4 mt-4 flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#D9D9DF]">{icon}</div> : null}
      </div>
      <div className="px-4 py-3 text-3xl font-semibold tabular-nums text-[#171717]">{value}</div>
      {detail ? <p className="border-t border-[#D9D9DF] px-4 py-2 text-xs text-[#666]">{detail}</p> : null}
    </div>
  );
}

export function DataPanel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-[4px] border border-[#D9D9DF] bg-white", className)}>
      <div className="grid min-h-14 grid-cols-[6px_1fr_auto] items-center gap-4 border-b border-[#D9D9DF]">
        <div className="h-full bg-[#E4002B]" />
        <h2 className="py-3 text-base font-semibold">{title}</h2>
        {action ? <div className="pr-4">{action}</div> : null}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

const pageIndex: Record<string, string> = {
  "/dashboard": "01",
  "/students": "02",
  "/clubs": "03",
  "/members": "04",
  "/applications": "05",
  "/activities": "06",
  "/registrations": "07",
  "/funds": "08",
  "/announcements": "09",
  "/reports": "10",
  "/assistant": "11",
};

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  const pathname = usePathname();
  const index = pageIndex[pathname] ?? "00";

  return (
    <div className="grid gap-4 border-b border-[#D9D9DF] bg-white lg:grid-cols-[116px_1fr_auto] lg:items-stretch">
      <div className="hidden border-r border-[#D9D9DF] px-6 py-5 lg:grid">
        <span className="text-xs text-[#666]">模块编号</span>
        <span className="mt-2 text-5xl font-semibold leading-none text-[#E4002B]">{index}</span>
      </div>
      <div className="px-4 py-5 lg:px-6">
        <h1 className="text-2xl font-semibold text-[#171717]">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#555]">{description}</p>
      </div>
      {children ? <div className="flex flex-wrap items-end gap-2 px-4 pb-5 lg:px-6">{children}</div> : null}
    </div>
  );
}

export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[4px] border border-[#D9D9DF] bg-white [&_tbody_tr:hover]:bg-[#F7F7F8]">
      {children}
    </div>
  );
}

export function SearchBox({ q, placeholder }: { q?: string; placeholder: string }) {
  return (
    <form className="flex w-full max-w-md items-center gap-2" action="">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777]" />
        <Input name="q" defaultValue={q} placeholder={placeholder} className="pl-9" />
      </div>
      <Button type="submit" variant="outline">
        查询
      </Button>
    </form>
  );
}

type ExportResource =
  | "students"
  | "clubs"
  | "members"
  | "applications"
  | "activities"
  | "registrations"
  | "funds"
  | "announcements";

function exportHref(resource: ExportResource, q?: string) {
  const params = new URLSearchParams();
  if (q) {
    params.set("q", q);
  }

  const query = params.toString();
  return `/api/export/${resource}${query ? `?${query}` : ""}`;
}

export function ExportButton({ resource, q }: { resource: ExportResource; q?: string }) {
  return (
    <Button asChild variant="outline">
      <Link href={exportHref(resource, q)} prefetch={false}>
        <Download className="h-4 w-4" />
        导出 CSV
      </Link>
    </Button>
  );
}

export function Pagination({
  page,
  pageCount,
  q,
  basePath,
}: {
  page: number;
  pageCount: number;
  q?: string;
  basePath: string;
}) {
  const query = q ? `&q=${encodeURIComponent(q)}` : "";
  const prev = Math.max(1, page - 1);
  const next = Math.min(pageCount, page + 1);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#D9D9DF] px-4 py-3 text-sm">
      <span className="tabular-nums text-[#555]">
        第 {page} / {pageCount} 页
      </span>
      <div className="flex items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`${basePath}?page=${prev}${query}`}>上一页</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`${basePath}?page=${next}${query}`}>下一页</Link>
        </Button>
      </div>
    </div>
  );
}

export function FormDialog({
  title,
  triggerLabel,
  action,
  submitLabel = "保存",
  children,
  icon,
  triggerVariant = "accent",
}: {
  title: string;
  triggerLabel: string;
  action: (formData: FormData) => void | FormActionResult | Promise<void | FormActionResult>;
  submitLabel?: string;
  children: ReactNode;
  icon?: ReactNode;
  triggerVariant?: ButtonProps["variant"];
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setErrorMessage(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await action(formData);
      if (result && result.ok === false) {
        setErrorMessage(result.message ?? "保存失败，请检查输入后重试。");
        return;
      }
      setOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存失败，请检查输入后重试。");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Trigger asChild>
        <Button variant={triggerVariant}>
          {icon ?? <Plus className="h-4 w-4" />}
          {triggerLabel}
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 grid max-h-[88vh] w-[calc(100vw-32px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[4px] border border-[#171717] bg-white">
          <div className="flex items-center justify-between border-b border-[#D9D9DF] px-5 py-4">
            <DialogPrimitive.Title className="text-lg font-semibold">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="关闭">
                <X className="h-4 w-4" />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <form onSubmit={handleSubmit} className="grid max-h-[72vh] gap-4 overflow-y-auto p-5">
            {children}
            {errorMessage ? (
              <p role="alert" className="rounded-[4px] border border-[#E4002B] bg-[#FFF5F7] px-3 py-2 text-sm text-[#9F001E]">
                {errorMessage}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 border-t border-[#D9D9DF] pt-4">
              <DialogPrimitive.Close asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  取消
                </Button>
              </DialogPrimitive.Close>
              <Button type="submit" variant="default" disabled={isSubmitting} aria-busy={isSubmitting}>
                {isSubmitting ? "保存中..." : submitLabel}
              </Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function DeleteButton({
  id,
  action,
  label = "删除",
}: {
  id: number;
  action: (formData: FormData) => void | Promise<void>;
  label?: string;
}) {
  return (
    <AlertDialogPrimitive.Root>
      <AlertDialogPrimitive.Trigger asChild>
        <Button variant="ghost" size="sm" className="text-[#E4002B] hover:bg-[#E4002B]/10">
          {label}
        </Button>
      </AlertDialogPrimitive.Trigger>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <AlertDialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[4px] border border-[#171717] bg-white p-5">
          <AlertDialogPrimitive.Title className="flex items-center gap-2 text-lg font-semibold">
            <AlertTriangle className="h-5 w-5 text-[#E4002B]" />
            确认删除
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="mt-3 text-sm leading-6 text-[#555]">
            删除后相关记录可能受到关联约束影响，请确认该操作符合当前管理流程。
          </AlertDialogPrimitive.Description>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialogPrimitive.Cancel asChild>
              <Button type="button" variant="outline">
                取消
              </Button>
            </AlertDialogPrimitive.Cancel>
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <AlertDialogPrimitive.Action asChild>
                <Button type="submit" variant="destructive">
                  确认删除
                </Button>
              </AlertDialogPrimitive.Action>
            </form>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}

export function DatabaseNotice({ error }: { error: string }) {
  return (
    <div className="m-6 rounded-[4px] border border-[#E4002B] bg-white p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-1 h-5 w-5 text-[#E4002B]" />
        <div>
          <h2 className="text-lg font-semibold">数据库尚未连接成功</h2>
          <p className="mt-2 text-sm leading-6 text-[#555]">
            请复制 `.env.example` 为 `.env`，填写本机 MySQL 密码后执行 `npm run db:push` 和 `npm run db:seed`。
          </p>
          <p className="mt-2 break-all rounded-[4px] border border-[#D9D9DF] bg-[#F7F7F8] p-3 text-xs text-[#555]">
            {error}
          </p>
        </div>
      </div>
    </div>
  );
}
