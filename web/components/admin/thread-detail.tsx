"use client";

import { memo, useState, useCallback } from "react";
import { Loader2, Copy, Check, MessageSquare } from "lucide-react";
import type { Thread, ThreadState } from "@langchain/langgraph-sdk";
import { cn } from "@/lib/utils";
import { ThreadMessage } from "./thread-message";
import { ToolCallBlock } from "./tool-call-block";

interface ThreadDetailProps {
  thread: Thread;
  state: ThreadState;
  loading: boolean;
}

const statusColors: Record<string, string> = {
  idle: "bg-green-100 text-green-700",
  busy: "bg-yellow-100 text-yellow-700",
  error: "bg-red-100 text-red-700",
  interrupted: "bg-orange-100 text-orange-700",
};

// --- Message grouping ---

interface MessageLike {
  type: string;
  content: unknown;
  id?: string;
  tool_calls?: Array<{ name: string; args: Record<string, unknown>; id?: string }>;
  tool_call_id?: string;
  name?: string;
  status?: string;
  response_metadata?: Record<string, unknown>;
}

type RenderItem =
  | { kind: "human"; message: MessageLike }
  | { kind: "ai-text"; message: MessageLike }
  | { kind: "tool-group"; aiMessage: MessageLike; results: MessageLike[] }
  | { kind: "tool-orphan"; message: MessageLike };

function groupMessages(rawMessages: unknown[]): RenderItem[] {
  const messages = rawMessages as MessageLike[];
  const items: RenderItem[] = [];
  const consumedIds = new Set<string>();

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];

    if (msg.type === "human") {
      items.push({ kind: "human", message: msg });
    } else if (msg.type === "ai" && msg.tool_calls?.length) {
      const callIds = new Set(msg.tool_calls.map((tc) => tc.id).filter(Boolean));
      const results: MessageLike[] = [];
      for (let j = i + 1; j < messages.length; j++) {
        const next = messages[j];
        if (next.type === "tool" && next.tool_call_id && callIds.has(next.tool_call_id)) {
          results.push(next);
          if (next.id) consumedIds.add(next.id);
        }
        if (next.type !== "tool") break;
      }
      items.push({ kind: "tool-group", aiMessage: msg, results });
    } else if (msg.type === "ai") {
      const content =
        typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
      if (content.trim()) {
        items.push({ kind: "ai-text", message: msg });
      }
    } else if (msg.type === "tool" && !consumedIds.has(msg.id ?? "")) {
      items.push({ kind: "tool-orphan", message: msg });
    }
  }

  return items;
}

// --- Copy button ---

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="text-muted-foreground hover:text-foreground transition-colors"
      title="Copy to clipboard"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

// --- Empty state ---

export function ThreadDetailEmpty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
      <MessageSquare className="h-8 w-8" />
      <p className="text-sm">Select a thread to view details</p>
    </div>
  );
}

// --- Main component ---

function ThreadDetailComponent({ thread, state, loading }: ThreadDetailProps) {
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const metadata = (state.metadata ?? {}) as Record<string, unknown>;
  const userId = (metadata.user_id as string) ?? "unknown";
  const step = (metadata.step as number) ?? 0;

  const rawMessages = ((thread.values as Record<string, unknown>)?.messages ??
    []) as unknown[];

  // Extract model name from first AI message
  const firstAi = rawMessages.find(
    (m) => (m as MessageLike).type === "ai"
  ) as MessageLike | undefined;
  const modelName =
    (firstAi?.response_metadata?.model_name as string) ?? undefined;

  const items = groupMessages(rawMessages);

  return (
    <div className="flex flex-1 flex-col h-full">
      {/* Metadata bar */}
      <div className="border-b border-border bg-card px-4 py-3 flex-shrink-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Thread:</span>
            <code className="font-mono text-foreground">
              {thread.thread_id.slice(0, 12)}...
            </code>
            <CopyButton text={thread.thread_id} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">User:</span>
            <code className="font-mono font-medium text-foreground">{userId}</code>
            <CopyButton text={userId} />
          </div>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
              statusColors[thread.status] ?? "bg-secondary text-foreground"
            )}
          >
            {thread.status}
          </span>
          <span className="text-muted-foreground">
            Steps: {step}
          </span>
          {modelName && (
            <span className="text-muted-foreground">
              Model: <code className="font-mono">{modelName}</code>
            </span>
          )}
        </div>
        <div className="flex gap-4 mt-1 text-[11px] text-muted-foreground">
          <span>Created: {new Date(thread.created_at).toLocaleString()}</span>
          <span>Updated: {new Date(thread.updated_at).toLocaleString()}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No messages in this thread
          </p>
        )}

        {items.map((item, i) => {
          if (item.kind === "human") {
            return (
              <ThreadMessage
                key={item.message.id ?? i}
                type="human"
                content={
                  typeof item.message.content === "string"
                    ? item.message.content
                    : JSON.stringify(item.message.content)
                }
                id={item.message.id}
              />
            );
          }

          if (item.kind === "ai-text") {
            const meta = item.message.response_metadata ?? {};
            return (
              <ThreadMessage
                key={item.message.id ?? i}
                type="ai-text"
                content={
                  typeof item.message.content === "string"
                    ? item.message.content
                    : JSON.stringify(item.message.content)
                }
                id={item.message.id}
                modelName={meta.model_name as string | undefined}
              />
            );
          }

          if (item.kind === "tool-group") {
            return (
              <ToolCallBlock
                key={item.aiMessage.id ?? i}
                toolCalls={item.aiMessage.tool_calls ?? []}
                toolResults={item.results.map((r) => ({
                  content:
                    typeof r.content === "string"
                      ? r.content
                      : JSON.stringify(r.content),
                  name: r.name,
                  tool_call_id: r.tool_call_id,
                  status: r.status,
                }))}
              />
            );
          }

          // tool-orphan fallback
          return (
            <div
              key={(item.message as MessageLike).id ?? i}
              className="rounded-lg border border-border bg-secondary/20 px-4 py-2 text-xs font-mono"
            >
              <p className="text-muted-foreground">
                Tool result ({(item.message as MessageLike).name}):
              </p>
              <pre className="whitespace-pre-wrap mt-1">
                {typeof (item.message as MessageLike).content === "string"
                  ? ((item.message as MessageLike).content as string)
                  : JSON.stringify((item.message as MessageLike).content)}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ThreadDetail = memo(ThreadDetailComponent);
