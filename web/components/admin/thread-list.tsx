"use client";

import { memo } from "react";
import { MessageSquare } from "lucide-react";
import type { Thread } from "@langchain/langgraph-sdk";
import { cn } from "@/lib/utils";

interface ThreadListProps {
  threads: Thread[];
  selectedId: string | null;
  onSelect: (threadId: string) => void;
  loading: boolean;
}

function formatRelativeTime(dateString: string): string {
  const diffSec = Math.floor(
    (Date.now() - new Date(dateString).getTime()) / 1000
  );
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

const statusColors: Record<string, string> = {
  idle: "bg-green-100 text-green-700",
  busy: "bg-yellow-100 text-yellow-700",
  error: "bg-red-100 text-red-700",
  interrupted: "bg-orange-100 text-orange-700",
};

function getFirstHumanMessage(thread: Thread): string {
  const messages = (thread.values as Record<string, unknown>)
    ?.messages as Array<{ type: string; content: string }> | undefined;
  if (!messages) return "No messages";
  const first = messages.find((m) => m.type === "human");
  if (!first) return "No user messages";
  const text =
    typeof first.content === "string"
      ? first.content
      : JSON.stringify(first.content);
  return text.length > 60 ? text.slice(0, 60) + "..." : text;
}

function getMessageCount(thread: Thread): number {
  const messages = (thread.values as Record<string, unknown>)
    ?.messages as Array<unknown> | undefined;
  return messages?.length ?? 0;
}

function ThreadListComponent({
  threads,
  selectedId,
  onSelect,
  loading,
}: ThreadListProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-1 p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-lg bg-secondary animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 p-8 text-muted-foreground">
        <MessageSquare className="h-8 w-8" />
        <p className="text-sm">No threads found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 p-2">
      {threads.map((thread) => (
        <button
          key={thread.thread_id}
          onClick={() => onSelect(thread.thread_id)}
          className={cn(
            "flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors",
            "hover:bg-secondary/70",
            selectedId === thread.thread_id
              ? "bg-secondary border-l-2 border-primary"
              : "border-l-2 border-transparent"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-muted-foreground">
              {thread.thread_id.slice(0, 8)}
            </span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                statusColors[thread.status] ?? "bg-secondary text-foreground"
              )}
            >
              {thread.status}
            </span>
          </div>
          <p className="text-sm text-foreground truncate">
            {getFirstHumanMessage(thread)}
          </p>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{getMessageCount(thread)} messages</span>
            <span>{formatRelativeTime(thread.updated_at)}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

export const ThreadList = memo(ThreadListComponent);
