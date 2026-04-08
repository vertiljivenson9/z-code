import ZAI from 'z-ai-web-dev-sdk';
import { NextRequest } from 'next/server';
import { getTools, findToolByName, getToolDefinitions } from '@/lib/tools/registry';
import { buildSystemPrompt } from '@/lib/tools/system-prompt';
import { runTools } from '@/lib/tools/orchestration';
import type { ToolUseContext, TodoItem, ToolResult } from '@/lib/tools/types';

// ============================================================
// Z-CODE AGENT ENGINE v2 — Claude Code QueryEngine pattern
// 50 tool rounds, streaming SSE, concurrent execution, 12 tools
// ============================================================

const MAX_TOOL_ROUNDS = 50;
const MAX_CONCURRENT_TOOLS = 10;

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Execute a single tool and format result for LLM
async function executeSingleTool(toolName: string, toolInput: any, context: ToolUseContext): Promise<{ content: string; isError: boolean }> {
  const tool = findToolByName(toolName);
  if (!tool) {
    return { content: JSON.stringify({ error: `Unknown tool: ${toolName}` }), isError: true };
  }

  try {
    const result = await tool.execute(toolInput, context);
    return {
      content: JSON.stringify(result.data || { success: result.success }),
      isError: !result.success,
    };
  } catch (error: any) {
    return {
      content: JSON.stringify({ error: error.message }),
      isError: true,
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { messages, mode, todos: initialTodos } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages array is required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const zai = await ZAI.create();
    const sessionId = generateId();
    const toolDefs = getTools();
    const llmTools = getToolDefinitions();
    const toolsMap = new Map(toolDefs.map(t => [t.name, t]));

    // Build context
    let todos: TodoItem[] = initialTodos || [];
    const readFileState = new Map<string, any>();
    const toolContext: ToolUseContext = {
      cwd: '/home/z/my-project',
      readFileState,
      sessionId,
      todos,
      setTodos: (newTodos) => { todos = newTodos; },
    };

    // Build system prompt
    const systemPrompt = buildSystemPrompt(toolDefs, mode);

    // Build initial messages
    const apiMessages: any[] = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: any) => ({ role: m.role, content: m.content })),
    ];

    // SSE streaming
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: any) => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        };

        try {
          const allToolCalls: any[] = [];
          const startTime = Date.now();

          // === AGENT LOOP (up to 50 rounds) ===
          for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
            // Call LLM
            const completion = await zai.chat.completions.create({
              messages: apiMessages,
              tools: llmTools,
              tool_choice: 'auto',
            });

            const choice = completion.choices?.[0];
            if (!choice) {
              sendEvent('text', { content: 'No response from model.' });
              break;
            }

            const assistantMessage = choice.message;
            const content = assistantMessage?.content || '';
            const toolCalls = (assistantMessage as any)?.tool_calls || [];

            // No tool calls = final answer
            if (!toolCalls || toolCalls.length === 0) {
              if (content) {
                sendEvent('text', { content });
              }
              break;
            }

            // Send thinking event if there's content alongside tools
            if (content) {
              sendEvent('thinking', { content, round: round + 1 });
            }

            // Add assistant message to conversation
            apiMessages.push({
              role: 'assistant',
              content: content || null,
              tool_calls: toolCalls,
            });

            // Build tool call requests
            const toolCallRequests = toolCalls.map((tc: any) => ({
              id: tc.id,
              name: tc.function.name,
              input: JSON.parse(tc.function.arguments || '{}'),
            }));

            // Send tool_start events
            for (const tc of toolCallRequests) {
              sendEvent('tool_start', { toolName: tc.name, toolUseId: tc.id, input: tc.input });
            }

            // Execute tools (concurrent for read-only, serial for writes)
            const results = await runTools(toolCallRequests, toolsMap, toolContext);

            // Send tool_result events and build tool results for LLM
            const toolResults: any[] = [];
            for (const result of results) {
              const resultContent = typeof result.result === 'string'
                ? result.result
                : JSON.stringify(result.result.data || result.result);

              sendEvent('tool_result', {
                toolName: result.name,
                toolUseId: result.id,
                success: result.result.success,
                data: result.result.data,
                error: result.result.error,
                duration: result.duration,
              });

              // Track for UI
              allToolCalls.push({
                id: result.id,
                name: result.name,
                input: result.input,
                result: resultContent,
                duration: result.duration,
                success: result.result.success,
              });

              toolResults.push({
                role: 'tool',
                tool_call_id: result.id,
                content: resultContent,
              });
            }

            // Add tool results to conversation
            apiMessages.push(...toolResults);
          }

          // Done
          const totalDuration = Date.now() - startTime;
          sendEvent('done', {
            totalRounds: allToolCalls.length > 0 ? 'multi' : '0',
            toolUses: allToolCalls.length,
            duration: totalDuration,
            toolCalls: allToolCalls,
          });

        } catch (error: any) {
          sendEvent('error', { message: error.message || 'Agent execution failed' });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Agent initialization failed', message: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
