import { AssistantChat } from "@/components/assistant-chat";
import { PageHeader } from "@/components/ui";
import { requireCanView } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  await requireCanView("assistant");

  return (
    <>
      <PageHeader
        title="智能社团助手"
        description="查询社团数据、整理运营总结，并生成管理建议。"
      />
      <AssistantChat />
    </>
  );
}
