import { resolveAgentTool, type AgentPayload } from "@/lib/agent-tools";

export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function sse(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function getModelConfig() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");

  if (!apiKey || !model) {
    throw new Error("MiMo API 未配置完整，请在 .env 中填写 OPENAI_API_KEY 和 OPENAI_MODEL。");
  }

  return { apiKey, model, baseUrl };
}

async function streamCompatibleModel(
  controller: ReadableStreamDefaultController<Uint8Array>,
  message: string,
  payload: AgentPayload,
) {
  const { apiKey, model, baseUrl } = getModelConfig();

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.2,
      max_tokens: 700,
      messages: [
        {
          role: "system",
          content:
            "你是高校社团管理系统的安全数据助手。所有回答都必须基于用户问题和提供的固定工具结果；不要编写 SQL；不要索要数据库凭据；不要声称执行了工具结果以外的操作。请使用简洁、清晰的 Markdown 输出，优先给结论，再给关键数据和管理建议；如果工具结果不足以回答，要说明缺少哪些信息。",
        },
        {
          role: "user",
          content: `用户问题：${message}\n\n固定工具结果 JSON：${JSON.stringify(payload)}`,
        },
      ],
    }),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    const message = detail.trim() || response.statusText || "未知错误";
    throw new Error(`MiMo API 调用失败（${response.status}）：${message.slice(0, 300)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emitted = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      const dataLines = part
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim());

      for (const line of dataLines) {
        if (!line || line === "[DONE]") continue;

        try {
          const parsed = JSON.parse(line);
          const text =
            parsed?.choices?.[0]?.delta?.content ??
            parsed?.choices?.[0]?.message?.content ??
            parsed?.choices?.[0]?.text ??
            "";

          if (text) {
            emitted = true;
            controller.enqueue(sse("token", { text }));
          }
        } catch {
          continue;
        }
      }
    }
  }

  if (!emitted) {
    throw new Error("MiMo API 没有返回可显示的内容。");
  }
}

export async function POST(request: Request) {
  const { message } = await request.json();
  const normalizedMessage = String(message ?? "").trim();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (!normalizedMessage) {
          controller.enqueue(sse("error", { message: "请输入问题" }));
          controller.close();
          return;
        }

        const payload = await resolveAgentTool(normalizedMessage);
        controller.enqueue(sse("meta", { payload }));
        await streamCompatibleModel(controller, normalizedMessage, payload);
        controller.enqueue(sse("done", { ok: true }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "智能助手处理失败";
        controller.enqueue(sse("error", { message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
