import { AssistantChat } from "@/components/assistant-chat";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function AssistantPage() {
  return (
    <>
      <PageHeader
        title="智能社团助手"
        description="通过固定工具函数提供安全数据上下文，再调用 MiMo API 生成社团查询、总结和管理建议，不开放任意 SQL 执行。"
      />
      <AssistantChat />
    </>
  );
}
