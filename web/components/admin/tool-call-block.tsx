"use client";

import { memo, useState } from "react";
import { Wrench, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolCall {
  name: string;
  args: Record<string, unknown>;
  id?: string;
}

interface ToolResult {
  content: string;
  name?: string;
  tool_call_id?: string;
  status?: string;
}

interface ToolCallBlockProps {
  toolCalls: ToolCall[];
  toolResults: ToolResult[];
}

function ToolCallBlockComponent({ toolCalls, toolResults }: ToolCallBlockProps) {
  return (
    <div className="flex flex-col gap-3">
      {toolCalls.map((call) => {
        const result = toolResults.find((r) => r.tool_call_id === call.id);
        return (
          <SingleToolCall key={call.id ?? call.name} call={call} result={result} />
        );
      })}
    </div>
  );
}

function SingleToolCall({
  call,
  result,
}: {
  call: ToolCall;
  result?: ToolResult;
}) {
  const [expanded, setExpanded] = useState(false);
  const resultText =
    typeof result?.content === "string"
      ? result.content
      : JSON.stringify(result?.content);
  const isLong = resultText && resultText.length > 500;
  const isError = result?.status === "error";

  return (
    <div
      className={cn(
        "rounded-lg border p-3 text-sm",
        isError ? "border-destructive/50 bg-destructive/5" : "border-border bg-secondary/30"
      )}
    >
      <div className="flex items-center gap-2 font-medium text-foreground">
        <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
        <span>Tool Call: </span>
        <code className="rounded bg-secondary px-1.5 py-0.5 text-xs font-mono">
          {call.name}
        </code>
      </div>

      <div className="mt-2">
        <p className="text-xs text-muted-foreground mb-1">Arguments:</p>
        <pre className="rounded bg-background border border-border p-2 text-xs font-mono overflow-x-auto">
          {JSON.stringify(call.args, null, 2)}
        </pre>
      </div>

      {result && (
        <div className="mt-2">
          <p
            className={cn(
              "text-xs mb-1",
              isError ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {isError ? "Error:" : "Result:"}
          </p>
          <div
            className={cn(
              "rounded border p-2 text-xs font-mono overflow-x-auto whitespace-pre-wrap",
              isError
                ? "bg-destructive/5 border-destructive/30"
                : "bg-background border-border"
            )}
          >
            {isLong && !expanded ? (
              <>
                {resultText.slice(0, 500)}...
                <button
                  onClick={() => setExpanded(true)}
                  className="ml-1 text-primary hover:underline inline-flex items-center gap-0.5"
                >
                  <ChevronDown className="h-3 w-3" />
                  Show more
                </button>
              </>
            ) : (
              <>
                {resultText}
                {isLong && (
                  <button
                    onClick={() => setExpanded(false)}
                    className="ml-1 text-primary hover:underline inline-flex items-center gap-0.5"
                  >
                    <ChevronRight className="h-3 w-3" />
                    Show less
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {!result && (
        <p className="mt-2 text-xs text-muted-foreground italic">
          No result received
        </p>
      )}

      {call.id && (
        <p className="mt-2 text-[10px] text-muted-foreground font-mono">
          Call ID: {call.id}
        </p>
      )}
    </div>
  );
}

export const ToolCallBlock = memo(ToolCallBlockComponent);
