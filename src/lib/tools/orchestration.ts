// ============================================================
// TOOL ORCHESTRATION — Claude Code toolOrchestration.ts pattern
// Concurrent execution for read-only tools, serial for writes
// ============================================================

import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

interface ToolCallRequest {
  id: string;
  name: string;
  input: any;
}

interface ToolCallResponse {
  id: string;
  name: string;
  input: any;
  result: ToolResult;
  duration: number;
}

type Batch = { isConcurrencySafe: boolean; calls: ToolCallRequest[] };

// Partition tool calls into safe (read-only) and non-safe (write) batches
export function partitionToolCalls(
  calls: ToolCallRequest[],
  tools: Map<string, ToolDefinition>,
): Batch[] {
  return calls.reduce((acc: Batch[], call) => {
    const tool = tools.get(call.name);
    const isSafe = tool?.isConcurrencySafe ? tool.isConcurrencySafe(call.input) : false;

    if (isSafe && acc[acc.length - 1]?.isConcurrencySafe) {
      acc[acc.length - 1]!.calls.push(call);
    } else {
      acc.push({ isConcurrencySafe: isSafe, calls: [call] });
    }
    return acc;
  }, []);
}

// Execute tools concurrently (for read-only tools)
export async function executeToolsConcurrently(
  calls: ToolCallRequest[],
  tools: Map<string, ToolDefinition>,
  context: ToolUseContext,
  maxConcurrency: number = 10,
): Promise<ToolCallResponse[]> {
  const results: ToolCallResponse[] = [];

  const executing = new Set<Promise<void>>();

  for (const call of calls) {
    const promise = (async () => {
      const tool = tools.get(call.name);
      if (!tool) {
        results.push({ id: call.id, name: call.name, input: call.input, result: { success: false, error: `Unknown tool: ${call.name}` }, duration: 0 });
        return;
      }
      const start = Date.now();
      try {
        const result = await tool.execute(call.input, context);
        results.push({ id: call.id, name: call.name, input: call.input, result, duration: Date.now() - start });
      } catch (error: any) {
        results.push({ id: call.id, name: call.name, input: call.input, result: { success: false, error: error.message }, duration: Date.now() - start });
      }
    })();

    executing.add(promise);
    promise.then(() => executing.delete(promise));

    if (executing.size >= maxConcurrency) {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);
  return results;
}

// Execute tools serially (for write tools)
export async function executeToolsSerially(
  calls: ToolCallRequest[],
  tools: Map<string, ToolDefinition>,
  context: ToolUseContext,
): Promise<ToolCallResponse[]> {
  const results: ToolCallResponse[] = [];
  for (const call of calls) {
    const tool = tools.get(call.name);
    if (!tool) {
      results.push({ id: call.id, name: call.name, input: call.input, result: { success: false, error: `Unknown tool: ${call.name}` }, duration: 0 });
      continue;
    }
    const start = Date.now();
    try {
      const result = await tool.execute(call.input, context);
      results.push({ id: call.id, name: call.name, input: call.input, result, duration: Date.now() - start });
    } catch (error: any) {
      results.push({ id: call.id, name: call.name, input: call.input, result: { success: false, error: error.message }, duration: Date.now() - start });
    }
  }
  return results;
}

// Main entry point — partitions and executes
export async function runTools(
  calls: ToolCallRequest[],
  tools: Map<string, ToolDefinition>,
  context: ToolUseContext,
): Promise<ToolCallResponse[]> {
  const batches = partitionToolCalls(calls, tools);
  const allResults: ToolCallResponse[] = [];

  for (const batch of batches) {
    if (batch.isConcurrencySafe) {
      const results = await executeToolsConcurrently(batch.calls, tools, context);
      allResults.push(...results);
    } else {
      const results = await executeToolsSerially(batch.calls, tools, context);
      allResults.push(...results);
    }
  }

  return allResults;
}
