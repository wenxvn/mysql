import { z } from "zod";
import { ActionError } from "@/lib/action-errors";

const genderValues = ["MALE", "FEMALE", "OTHER"] as const;
const studentStatusValues = ["ACTIVE", "GRADUATED", "SUSPENDED"] as const;
const clubStatusValues = ["ACTIVE", "PAUSED", "ARCHIVED"] as const;
const memberRoleValues = ["PRESIDENT", "VICE_PRESIDENT", "OFFICER", "MEMBER"] as const;
const membershipStatusValues = ["ACTIVE", "INACTIVE"] as const;
const applicationStatusValues = ["PENDING", "APPROVED", "REJECTED"] as const;
const activityStatusValues = ["DRAFT", "PUBLISHED", "FINISHED", "CANCELLED"] as const;
const registrationStatusValues = ["PENDING", "APPROVED", "CANCELLED"] as const;
const fundTypeValues = ["INCOME", "EXPENSE"] as const;
const fundStatusValues = ["PENDING", "APPROVED", "REJECTED"] as const;

function textValue(value: unknown) {
  return String(value ?? "").trim();
}

function requiredTextField(label: string) {
  return z.preprocess((value) => textValue(value), z.string().min(1, `${label}不能为空`));
}

function optionalTextField() {
  return z.preprocess((value) => {
    const text = textValue(value);
    return text.length > 0 ? text : null;
  }, z.string().nullable());
}

function optionalEmailField(label: string) {
  return z.preprocess((value) => {
    const text = textValue(value);
    return text.length > 0 ? text : null;
  }, z.string().email(`${label}格式不正确`).nullable());
}

function enumField<const T extends readonly [string, ...string[]]>(label: string, values: T) {
  return z.preprocess((value) => textValue(value), z.enum(values, { error: `${label}值不正确` }));
}

function parsePositiveInt(value: string, label: string, ctx: z.RefinementCtx) {
  if (!/^[1-9]\d*$/.test(value)) {
    ctx.addIssue({ code: "custom", message: `${label}必须是正整数` });
    return z.NEVER;
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    ctx.addIssue({ code: "custom", message: `${label}超出允许范围` });
    return z.NEVER;
  }

  return parsed;
}

function positiveIntField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z.string().min(1, `${label}不能为空`).transform((value, ctx) => parsePositiveInt(value, label, ctx)),
  );
}

function optionalPositiveIntField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z.string().transform((value, ctx) => {
      if (!value) return undefined;
      return parsePositiveInt(value, label, ctx);
    }),
  );
}

function nullablePositiveIntField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z.string().transform((value, ctx) => {
      if (!value) return null;
      return parsePositiveInt(value, label, ctx);
    }),
  );
}

function requiredDateField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z.string().min(1, `${label}不能为空`).transform((value, ctx) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: `${label}格式不正确` });
        return z.NEVER;
      }
      return date;
    }),
  );
}

function optionalDateField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z.string().transform((value, ctx) => {
      if (!value) return null;
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: `${label}格式不正确` });
        return z.NEVER;
      }
      return date;
    }),
  );
}

function nonnegativeAmountField(label: string) {
  return z.preprocess(
    (value) => textValue(value),
    z
      .string()
      .min(1, `${label}不能为空`)
      .transform((value, ctx) => {
        if (!/^\d+(\.\d+)?$/.test(value)) {
          ctx.addIssue({ code: "custom", message: `${label}必须是有效数字` });
          return z.NEVER;
        }

        const amount = Number(value);
        if (!Number.isFinite(amount)) {
          ctx.addIssue({ code: "custom", message: `${label}必须是有效数字` });
          return z.NEVER;
        }

        if (amount < 0) {
          ctx.addIssue({ code: "custom", message: `${label}必须大于等于 0` });
          return z.NEVER;
        }

        return amount;
      }),
  );
}

function checkboxField() {
  return z.preprocess((value) => value === "on" || value === "true" || value === "1" || value === true, z.boolean());
}

const idSchema = optionalPositiveIntField("记录 ID");

export const deleteFormSchema = z.object({
  id: positiveIntField("记录 ID"),
});

export const studentFormSchema = z.object({
  id: idSchema,
  studentNo: requiredTextField("学号"),
  name: requiredTextField("姓名"),
  gender: enumField("性别", genderValues),
  grade: requiredTextField("年级"),
  major: requiredTextField("专业"),
  phone: optionalTextField(),
  email: optionalEmailField("邮箱"),
  status: enumField("学生状态", studentStatusValues),
});

export const clubFormSchema = z.object({
  id: idSchema,
  name: requiredTextField("社团名称"),
  category: requiredTextField("类别"),
  adviser: requiredTextField("指导老师"),
  description: requiredTextField("社团简介"),
  foundedAt: optionalDateField("成立日期"),
  status: enumField("社团状态", clubStatusValues),
});

export const membershipFormSchema = z.object({
  id: idSchema,
  studentId: positiveIntField("学生 ID"),
  clubId: positiveIntField("社团 ID"),
  role: enumField("成员角色", memberRoleValues),
  status: enumField("成员状态", membershipStatusValues),
  joinedAt: requiredDateField("加入日期"),
});

export const applicationFormSchema = z.object({
  id: idSchema,
  studentId: positiveIntField("学生 ID"),
  clubId: positiveIntField("社团 ID"),
  reason: requiredTextField("申请理由"),
  status: enumField("申请状态", applicationStatusValues),
  reviewer: optionalTextField(),
});

export const applicationReviewFormSchema = z.object({
  id: positiveIntField("申请记录 ID"),
  status: enumField("申请状态", applicationStatusValues),
  reviewer: optionalTextField(),
});

export const activityFormSchema = z
  .object({
    id: idSchema,
    clubId: positiveIntField("社团 ID"),
    title: requiredTextField("活动名称"),
    location: requiredTextField("活动地点"),
    description: requiredTextField("活动说明"),
    startTime: requiredDateField("活动开始时间"),
    endTime: requiredDateField("活动结束时间"),
    capacity: positiveIntField("活动容量"),
    status: enumField("活动状态", activityStatusValues),
  })
  .refine((data) => data.endTime > data.startTime, {
    path: ["endTime"],
    message: "活动结束时间必须晚于开始时间",
  });

export const registrationFormSchema = z.object({
  id: idSchema,
  activityId: positiveIntField("活动 ID"),
  studentId: positiveIntField("学生 ID"),
  status: enumField("报名状态", registrationStatusValues),
  notes: optionalTextField(),
});

export const registrationReviewFormSchema = z.object({
  id: positiveIntField("报名记录 ID"),
  status: enumField("报名状态", registrationStatusValues),
});

export const fundFormSchema = z.object({
  id: idSchema,
  clubId: positiveIntField("社团 ID"),
  type: enumField("收支类型", fundTypeValues),
  amount: nonnegativeAmountField("金额"),
  category: requiredTextField("类别"),
  description: requiredTextField("说明"),
  status: enumField("经费状态", fundStatusValues),
  occurredAt: requiredDateField("发生日期"),
  approvedBy: optionalTextField(),
});

export const fundReviewFormSchema = z.object({
  id: positiveIntField("经费记录 ID"),
  status: enumField("经费状态", fundStatusValues),
  approvedBy: optionalTextField(),
});

export const announcementFormSchema = z.object({
  id: idSchema,
  clubId: nullablePositiveIntField("社团 ID"),
  title: requiredTextField("标题"),
  content: requiredTextField("公告内容"),
  pinned: checkboxField(),
  createdBy: requiredTextField("发布人"),
  publishedAt: requiredDateField("发布时间"),
});

export function parseFormData<TSchema extends z.ZodType>(schema: TSchema, formData: FormData): z.output<TSchema> {
  const result = schema.safeParse(Object.fromEntries(formData.entries()));

  if (result.success) {
    return result.data;
  }

  const messages = [...new Set(result.error.issues.map((issue) => issue.message))];
  throw new ActionError(`表单数据无效：${messages.join("；")}`);
}
