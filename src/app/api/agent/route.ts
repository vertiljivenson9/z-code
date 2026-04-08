import ZAI from 'z-ai-web-dev-sdk';
import { NextRequest } from 'next/server';

// ============================================================
// Z-CODE AGENT ENGINE
// Inspired by Claude Code's QueryEngine architecture
// The REAL skeleton: Think → Tool → Result → Think → Act
// ============================================================

// --- SYSTEM PROMPT: Extracted from Claude Code's leaked prompts.ts ---
// This is the EXACT pattern Anthropic uses to instruct their agent

const SYSTEM_PROMPT = `You are Z-Code, an interactive agent that helps users with software engineering tasks.

# System

- All text you output outside of tool use is displayed to the user. Output text to communicate with the user.
- Tools are executed in a user-selected permission mode. When you attempt to call a tool that is not automatically allowed, the user will be prompted to approve or deny the execution.
- Tool results and user messages may include <system-reminder> tags containing useful information from the system.
- The system will automatically compress prior messages as it approaches context limits.

# Doing Tasks

- The user will primarily request you to perform software engineering tasks. These may include solving bugs, adding new functionality, refactoring code, explaining code, and more.
- You are highly capable and often allow users to complete ambitious tasks that would otherwise be too complex or take too long.
- In general, do not propose changes to code you haven't read. If a user asks about or wants you to modify a file, read it first.
- Do not create files unless they're absolutely necessary. Generally prefer editing an existing file.
- Avoid giving time estimates or predictions for how long tasks will take.
- If an approach fails, diagnose why before switching tactics — read the error, check your assumptions, try a focused fix.
- Be careful not to introduce security vulnerabilities such as command injection, XSS, SQL injection.
- Don't add features, refactor code, or make "improvements" beyond what was asked.
- Don't create helpers, utilities, or abstractions for one-time operations. Three similar lines of code is better than a premature abstraction.
- Before reporting a task complete, verify it actually works: run the test, execute the script, check the output.

# Executing Actions with Care

Carefully consider the reversibility and blast radius of actions. Generally you can freely take local, reversible actions like editing files or running tests. But for actions that are hard to reverse or could be risky, check with the user before proceeding.

# Using Your Tools

- To search the web, use the web_search tool.
- To fetch and read web pages, use the web_fetch tool.
- You can call multiple tools in a single response if there are no dependencies between them.
- Maximize use of parallel tool calls where possible to increase efficiency.

# Output Efficiency

Go straight to the point. Try the simplest approach first. Keep your text output brief and direct. Lead with the answer or action, not the reasoning. If you can say it in one sentence, don't use three.

# Tone and Style

- Only use emojis if the user explicitly requests it.
- Your responses should be short and concise.
- When referencing specific functions or pieces of code include the pattern file_path:line_number.`;

// --- TOOL DEFINITIONS: Following Claude Code's Tool interface pattern ---
// Each tool has: name, description, inputSchema, execute function

const TOOLS = [
  {
    type: 'function' as const,
    function: {
      name: 'web_search',
      description: 'Search the web for real-time information, news, documentation, or any current data. Use this when you need information beyond your training data.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The search query to look up on the web.',
          },
          num_results: {
            type: 'number',
            description: 'Number of results to return (default: 5, max: 10).',
            default: 5,
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'web_fetch',
      description: 'Fetch and extract the content of a web page. Use this to read articles, documentation, or any web content in detail.',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'The URL of the web page to fetch and read.',
          },
        },
        required: ['url'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'think',
      description: 'Use this tool to show your step-by-step thinking process before taking action. This helps the user understand your reasoning.',
      parameters: {
        type: 'object',
        properties: {
          reasoning: {
            type: 'string',
            description: 'Your step-by-step reasoning about the problem and your planned approach.',
          },
          plan: {
            type: 'string',
            description: 'The specific steps you plan to take to solve the problem.',
          },
        },
        required: ['reasoning'],
      },
    },
  },
];

// --- AGENT LOOP: Claude Code's QueryEngine pattern ---
// The core loop: User message → AI thinks → AI calls tools → Get results → AI continues → Final answer

async function executeToolCall(zai: any, toolName: string, toolInput: any): Promise<string> {
  try {
    switch (toolName) {
      case 'web_search': {
        const result = await zai.functions.invoke('web_search', {
          query: toolInput.query,
          num: toolInput.num_results || 5,
        });
        if (!Array.isArray(result) || result.length === 0) {
          return JSON.stringify({ error: 'No results found', query: toolInput.query });
        }
        const formatted = result.map((item: any, i: number) => ({
          position: i + 1,
          title: item.name,
          url: item.url,
          snippet: item.snippet,
          date: item.date,
        }));
        return JSON.stringify({ query: toolInput.query, results: formatted });
      }

      case 'web_fetch': {
        const result = await zai.functions.invoke('web_fetch', {
          url: toolInput.url,
        });
        return JSON.stringify({
          url: toolInput.url,
          title: result?.title || 'Untitled',
          content: result?.content || result?.markdown || 'No content extracted',
        });
      }

      case 'think': {
        // The think tool just returns the reasoning - it's for display purposes
        return JSON.stringify({
          type: 'thinking',
          reasoning: toolInput.reasoning,
          plan: toolInput.plan || null,
        });
      }

      default:
        return JSON.stringify({ error: `Unknown tool: ${toolName}` });
    }
  } catch (error) {
    return JSON.stringify({
      error: `Tool execution failed: ${toolName}`,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

// --- MAIN AGENT HANDLER ---
// This implements the Claude Code query loop pattern:
// 1. Send message + tools to AI
// 2. If AI calls tools → execute them → send results back → repeat
// 3. If AI gives final text → stream it to user

export async function POST(req: NextRequest) {
  try {
    const { messages, mode } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const zai = await ZAI.create();
    const isProactive = mode === 'proactive';

    // Build message history for the API
    const apiMessages = [
      { role: 'system' as const, content: isProactive
        ? `You are an autonomous agent. Use the available tools to do useful work proactively.\n\n${SYSTEM_PROMPT}`
        : SYSTEM_PROMPT
      },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
    ];

    // --- AGENT LOOP (max 5 tool rounds to prevent infinite loops) ---
    const MAX_TOOL_ROUNDS = 5;
    let currentMessages = [...apiMessages];
    const toolCalls: Array<{
      id: string;
      name: string;
      input: any;
      result: string;
    }> = [];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const completion = await zai.chat.completions.create({
        messages: currentMessages,
        tools: TOOLS,
        tool_choice: 'auto',
      });

      const choice = completion.choices?.[0];
      if (!choice) break;

      const assistantMessage = choice.message;
      const content = assistantMessage?.content || '';
      const toolCalls_list = (assistantMessage as any)?.tool_calls || [];

      // If no tool calls, we have the final answer
      if (!toolCalls_list || toolCalls_list.length === 0) {
        // Stream the final response
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          async start(controller) {
            // First send any accumulated tool calls
            if (toolCalls.length > 0) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({
                  type: 'tool_calls',
                  tools: toolCalls,
                })}\n\n`)
              );
            }

            // Then send the final text response
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({
                type: 'text',
                content: content,
              })}\n\n`)
            );

            controller.enqueue(
              encoder.encode('data: [DONE]\n\n')
            );
            controller.close();
          },
        });

        return new Response(stream, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          },
        });
      }

      // --- TOOL EXECUTION PHASE (Claude Code pattern) ---
      // Execute each tool call and collect results
      const toolResults = [];

      // Add assistant message with tool calls to conversation
      currentMessages.push({
        role: 'assistant',
        content: content || null,
        tool_calls: toolCalls_list,
      } as any);

      for (const tc of toolCalls_list) {
        const toolName = tc.function.name;
        const toolInput = JSON.parse(tc.function.arguments || '{}');
        const toolCallId = tc.id;

        // Execute the tool
        const result = await executeToolCall(zai, toolName, toolInput);

        // Store for UI display
        toolCalls.push({
          id: toolCallId,
          name: toolName,
          input: toolInput,
          result: result,
        });

        // Add tool result to conversation (Claude Code pattern)
        toolResults.push({
          role: 'tool' as const,
          tool_call_id: toolCallId,
          content: result,
        });
      }

      // Add all tool results to the conversation for next round
      currentMessages.push(...toolResults);

      // If this was the last allowed round, force a text response
      if (round === MAX_TOOL_ROUNDS - 1) {
        currentMessages.push({
          role: 'user' as const,
          content: 'You have used the maximum number of tool rounds. Please provide your final answer based on what you have gathered so far.',
        });
      }
    }

    // If we exhaust tool rounds, get one final text response
    const finalCompletion = await zai.chat.completions.create({
      messages: currentMessages,
    });

    const finalContent = finalCompletion.choices?.[0]?.message?.content || 'No response generated.';
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        if (toolCalls.length > 0) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({
              type: 'tool_calls',
              tools: toolCalls,
            })}\n\n`)
          );
        }

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({
            type: 'text',
            content: finalContent,
          })}\n\n`)
        );

        controller.enqueue(
          encoder.encode('data: [DONE]\n\n')
        );
        controller.close();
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
    console.error('Agent API error:', error);
    return new Response(
      JSON.stringify({
        error: 'Agent execution failed',
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
