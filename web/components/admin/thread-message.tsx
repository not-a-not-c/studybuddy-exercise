"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Bot } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThreadMessageProps {
  type: "human" | "ai-text";
  content: string;
  id?: string;
  modelName?: string;
}

function ThreadMessageComponent({
  type,
  content,
  id,
  modelName,
}: ThreadMessageProps) {
  const isHuman = type === "human";

  return (
    <div
      className={cn(
        "rounded-lg border-l-3 px-4 py-3",
        isHuman
          ? "border-l-primary/60 bg-primary/5"
          : "border-l-green-500/60 bg-green-500/5"
      )}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <div
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-full",
            isHuman ? "bg-primary/10" : "bg-green-500/10"
          )}
        >
          {isHuman ? (
            <User className="h-3 w-3 text-primary" />
          ) : (
            <Bot className="h-3 w-3 text-green-600" />
          )}
        </div>
        <span className="text-xs font-medium text-foreground">
          {isHuman ? "Human" : "AI"}
        </span>
        {modelName && (
          <span className="text-[10px] text-muted-foreground font-mono">
            ({modelName})
          </span>
        )}
      </div>

      <div className="text-sm text-foreground">
        {isHuman ? (
          <p className="whitespace-pre-wrap">{content}</p>
        ) : (
          <div className="prose max-w-none text-sm text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-p:text-foreground prose-li:text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {id && (
        <p className="mt-1.5 text-[10px] text-muted-foreground font-mono">
          {id}
        </p>
      )}
    </div>
  );
}

export const ThreadMessage = memo(ThreadMessageComponent);
