/**
 * Admin data layer for fetching thread and conversation data
 * from the LangGraph API.
 */

import {
  Client,
  type Thread,
  type ThreadState,
  type ThreadStatus,
} from "@langchain/langgraph-sdk";

const client = new Client({
  apiUrl: process.env.NEXT_PUBLIC_LANGGRAPH_URL || "http://localhost:2024",
});

export async function fetchThreads(options?: {
  limit?: number;
  offset?: number;
  status?: ThreadStatus;
}): Promise<Thread[]> {
  return client.threads.search({
    limit: options?.limit ?? 20,
    offset: options?.offset ?? 0,
    status: options?.status,
    sortBy: "updated_at",
    sortOrder: "desc",
  });
}

export async function fetchThreadDetail(threadId: string): Promise<{
  thread: Thread;
  state: ThreadState;
}> {
  const [thread, state] = await Promise.all([
    client.threads.get(threadId),
    client.threads.getState(threadId),
  ]);
  return { thread, state };
}
