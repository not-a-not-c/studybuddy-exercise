"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import type { Thread, ThreadState } from "@langchain/langgraph-sdk";
import { fetchThreads, fetchThreadDetail } from "@/lib/admin-client";
import { ThreadList } from "@/components/admin/thread-list";
import { ThreadDetail, ThreadDetailEmpty } from "@/components/admin/thread-detail";

export default function AdminPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    thread: Thread;
    state: ThreadState;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchThreads();
      setThreads(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }

    let cancelled = false;
    setDetailLoading(true);

    fetchThreadDetail(selectedId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  return (
    <div className="flex h-dvh flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Chat
          </Link>
          <h1 className="text-lg font-semibold">Admin</h1>
        </div>
        <button
          onClick={loadThreads}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </header>

      {/* Error banner */}
      {error && (
        <div className="mx-4 mt-2 rounded-lg bg-destructive/10 px-4 py-2 text-sm text-destructive flex items-center justify-between">
          <span>
            <strong>Error:</strong> {error}
          </span>
          <button
            onClick={() => {
              setError(null);
              loadThreads();
            }}
            className="text-xs underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Two-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Thread list sidebar */}
        <aside className="w-80 flex-shrink-0 border-r border-border overflow-y-auto">
          <ThreadList
            threads={threads}
            selectedId={selectedId}
            onSelect={setSelectedId}
            loading={loading}
          />
        </aside>

        {/* Detail panel */}
        <main className="flex flex-1 overflow-hidden">
          {detail ? (
            <ThreadDetail
              thread={detail.thread}
              state={detail.state}
              loading={detailLoading}
            />
          ) : detailLoading ? (
            <ThreadDetail
              thread={{} as Thread}
              state={{} as ThreadState}
              loading={true}
            />
          ) : (
            <ThreadDetailEmpty />
          )}
        </main>
      </div>
    </div>
  );
}
