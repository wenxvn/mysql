"use client";

import { useRef, useState } from "react";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button, DataPanel, Input } from "@/components/ui";
import { cn } from "@/lib/utils";

type Payload = {
  title: string;
  metrics: { label: string; value: string | number }[];
  rows: Record<string, string | number>[];
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload?: Payload;
  streaming?: boolean;
};

const questions = [
  "查看系统运营概览",
  "查询成员人数最多的社团",
  "统计本月活动报名情况",
  "查看待审核入社申请",
  "分析社团经费使用情况",
  "生成社团管理风险预警",
  "分析社团健康度",
  "查看近期活动安排",
  "推荐适合 2400160414 加入的社团",
  "生成社团运营总结",
];

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseSseChunk(chunk: string) {
  const eventLine = chunk.split("\n").find((line) => line.startsWith("event:"));
  const dataLines = chunk
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim());

  const event = eventLine?.slice(6).trim() ?? "message";
  const dataText = dataLines.join("\n");
  return { event, data: dataText ? JSON.parse(dataText) : null };
}

function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="assistant-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

export function AssistantChat() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "你好，我会先调用固定数据工具获取社团上下文，再交给 MiMo API 生成回答。返回内容会按 Markdown 排版展示。",
    },
  ]);

  function updateAssistant(id: string, patch: Partial<Message> | ((message: Message) => Message)) {
    setMessages((current) =>
      current.map((message) => {
        if (message.id !== id) return message;
        return typeof patch === "function" ? patch(message) : { ...message, ...patch };
      }),
    );
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    });
  }

  async function ask(value: string) {
    const question = value.trim();
    if (!question || loading) return;

    const userId = nextId();
    const assistantId = nextId();
    setInput("");
    setLoading(true);
    setMessages((current) => [
      ...current,
      { id: userId, role: "user", content: question },
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });

      if (!response.body) {
        updateAssistant(assistantId, { content: "助手暂时无法回答。", streaming: false });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          if (!chunk.trim()) continue;
          const { event, data } = parseSseChunk(chunk);

          if (event === "meta") {
            updateAssistant(assistantId, { payload: data.payload });
          }

          if (event === "token") {
            updateAssistant(assistantId, (message) => ({
              ...message,
              content: `${message.content}${data.text}`,
            }));
          }

          if (event === "error") {
            updateAssistant(assistantId, { content: data.message ?? "助手暂时无法回答。", streaming: false });
          }

          if (event === "done") {
            updateAssistant(assistantId, { streaming: false });
          }
        }
      }
    } catch {
      updateAssistant(assistantId, { content: "助手连接失败，请确认数据库、网络和 MiMo API 配置。", streaming: false });
    } finally {
      setLoading(false);
      updateAssistant(assistantId, { streaming: false });
    }
  }

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-[340px_1fr] lg:p-6">
      <DataPanel
        title="常用问题"
        action={
          <span className="inline-flex items-center gap-1 text-xs text-[#666]">
            <Sparkles className="h-3.5 w-3.5 text-[#E4002B]" />
            MiMo API
          </span>
        }
      >
        <div className="grid gap-2">
          {questions.map((question, index) => (
            <button
              key={question}
              type="button"
              onClick={() => ask(question)}
              className="grid grid-cols-[34px_1fr] items-center rounded-[4px] border border-[#D9D9DF] bg-white text-left text-sm leading-6 transition-colors hover:border-[#171717] hover:bg-[#F7F7F8]"
            >
              <span className="flex h-full min-h-14 items-center justify-center border-r border-[#D9D9DF] text-xs tabular-nums text-[#E4002B]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="p-3">{question}</span>
            </button>
          ))}
        </div>
      </DataPanel>

      <section className="grid min-h-[700px] grid-rows-[auto_1fr_auto] rounded-[4px] border border-[#171717] bg-white">
        <div className="grid grid-cols-[1fr_auto] items-center border-b border-[#D9D9DF] px-4 py-3">
          <div>
            <h2 className="font-semibold">智能社团助手</h2>
            <p className="mt-1 text-xs text-[#666]">所有问题都会调用 MiMo API，并基于安全工具结果生成回答。</p>
          </div>
          <span className="rounded-[4px] border border-[#E4002B] px-2 py-1 text-xs text-[#E4002B]">Streaming</span>
        </div>

        <div ref={listRef} className="space-y-5 overflow-y-auto bg-[linear-gradient(#F7F7F8_1px,transparent_1px)] bg-[length:100%_44px] p-4">
          {messages.map((message) => (
            <div key={message.id} className={cn("grid gap-2", message.role === "user" && "justify-items-end")}>
              <div className="flex items-center gap-2 text-sm font-medium">
                {message.role === "assistant" ? <Bot className="h-4 w-4 text-[#E4002B]" /> : <UserRound className="h-4 w-4" />}
                {message.role === "assistant" ? "智能助手" : "我"}
              </div>
              <div
                className={cn(
                  "max-w-[920px] rounded-[4px] border p-3 text-sm leading-7",
                  message.role === "assistant" ? "border-[#D9D9DF] bg-white" : "border-[#171717] bg-[#171717] text-white",
                  message.role === "user" && "whitespace-pre-wrap",
                )}
              >
                {message.role === "assistant" ? (
                  message.content ? (
                    <MarkdownMessage content={message.content} />
                  ) : (
                    message.streaming ? "正在查询数据库并调用 MiMo API..." : ""
                  )
                ) : (
                  message.content
                )}
                {message.streaming ? <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-[#E4002B] align-middle" /> : null}
              </div>
              {message.payload ? (
                <div className="grid w-full max-w-[920px] gap-3 rounded-[4px] border border-[#D9D9DF] bg-white p-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {message.payload.metrics.map((metric) => (
                      <div key={metric.label} className="rounded-[4px] border border-[#D9D9DF] bg-[#F7F7F8] p-3">
                        <div className="text-xs text-[#666]">{metric.label}</div>
                        <div className="mt-2 text-lg font-semibold tabular-nums">{metric.value}</div>
                      </div>
                    ))}
                  </div>
                  {message.payload.rows.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[560px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#D9D9DF]">
                            {Object.keys(message.payload.rows[0]).map((key) => (
                              <th key={key} className="px-2 py-2 font-medium">
                                {key}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {message.payload.rows.slice(0, 6).map((row, rowIndex) => (
                            <tr key={rowIndex} className="border-b border-[#EFEFF2]">
                              {Object.values(row).map((value, cellIndex) => (
                                <td key={cellIndex} className="px-2 py-2 text-[#444]" title={String(value)}>
                                  {value}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <form
          className="flex gap-2 border-t border-[#D9D9DF] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            ask(input);
          }}
        >
          <Input value={input} onChange={(event) => setInput(event.target.value)} placeholder="输入你的社团数据问题" />
          <Button type="submit" disabled={loading} aria-label="发送">
            <Send className="h-4 w-4" />
            发送
          </Button>
        </form>
      </section>
    </div>
  );
}
