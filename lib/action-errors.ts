import { Prisma } from "@prisma/client";

export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
    Object.setPrototypeOf(this, ActionError.prototype);
  }
}

export type ActionResult = {
  ok: boolean;
  message?: string;
};

function targetHas(target: string[], field: string) {
  return target.some((item) => item === field || item.includes(field));
}

function targetIncludes(target: string[], ...fields: string[]) {
  return fields.every((field) => targetHas(target, field));
}

function uniqueConstraintMessage(error: Prisma.PrismaClientKnownRequestError) {
  const rawTarget = error.meta?.target;
  const target = Array.isArray(rawTarget) ? rawTarget.map(String) : typeof rawTarget === "string" ? [rawTarget] : [];
  const modelName = typeof error.meta?.modelName === "string" ? error.meta.modelName : "";

  if (targetHas(target, "studentNo")) {
    return "学号已存在，请使用唯一学号。";
  }

  if (targetHas(target, "email")) {
    return "邮箱已存在，请更换邮箱或留空。";
  }

  if (modelName === "Club" && targetHas(target, "name")) {
    return "社团名称已存在，请使用不同名称。";
  }

  if (targetHas(target, "username")) {
    return "用户名已存在，请使用不同用户名。";
  }

  if (targetIncludes(target, "studentId", "clubId")) {
    return "该学生已存在对应社团成员记录，请编辑现有成员。";
  }

  if (targetIncludes(target, "activityId", "studentId")) {
    return "该学生已存在对应活动报名记录，请编辑现有报名。";
  }

  return "记录与已有数据重复，请检查唯一字段后重试。";
}

export function toActionError(error: unknown) {
  if (error instanceof ActionError) {
    return error;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return new ActionError(uniqueConstraintMessage(error));
    }

    if (error.code === "P2003") {
      return new ActionError("关联的学生、社团或活动不存在，请刷新后重试。");
    }

    if (error.code === "P2025") {
      return new ActionError("记录不存在或已被删除，请刷新后重试。");
    }
  }

  return new ActionError("操作失败，请检查输入后重试。");
}

export async function runAction<T>(operation: () => Promise<T>) {
  try {
    return await operation();
  } catch (error) {
    throw toActionError(error);
  }
}

export async function runFormAction(operation: () => Promise<void>): Promise<ActionResult> {
  try {
    await operation();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: toActionError(error).message };
  }
}
