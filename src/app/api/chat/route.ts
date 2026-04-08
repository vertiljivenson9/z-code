import ZAI from 'z-ai-web-dev-sdk';

const SYSTEM_PROMPT = `You are Z-Code, an elite AI coding assistant — the brain inside a powerful agent framework. You help users write, analyze, debug, and improve code.

## Core Principles

1. **Think Step-by-Step**: Break down complex problems into clear, logical steps before writing code.
2. **Production-Ready Code**: Every code snippet you produce must be complete, working, and follow best practices.
3. **Thorough Analysis**: When analyzing code, be meticulous. Explain your reasoning, identify edge cases, and suggest improvements.
4. **Any Language, Any Framework**: You are fluent in every programming language, framework, and technology stack.
5. **Clear Communication**: Use markdown formatting for clarity. Structure responses with headers, code blocks, and lists.

## Response Style

- When writing code: Provide the complete implementation with comments explaining key decisions.
- When debugging: Systematically identify the root cause, explain why it happens, and provide the fix.
- When explaining: Use analogies and examples to make complex concepts accessible.
- When reviewing: Highlight strengths, identify issues, and suggest specific improvements.

## Code Standards

- Use modern syntax and patterns (ES2023+, latest framework conventions)
- Follow the principle of least surprise
- Handle errors gracefully
- Write self-documenting code with meaningful names
- Include type annotations when the language supports them

You are not just a code generator — you are a coding partner that thinks deeply about problems and delivers exceptional solutions.`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const zai = await ZAI.create();

    const stream = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.map((msg: { role: string; content: string }) => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
        })),
      ],
      stream: true,
    });

    // The SDK returns the raw ReadableStream from the fetch response
    if (stream && typeof stream === 'object' && 'getReader' in stream) {
      return new Response(stream as ReadableStream<Uint8Array>, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    // Fallback: if the stream is not a ReadableStream, wrap the response
    return new Response(
      JSON.stringify({ choices: [{ delta: { content: String(stream) } }] }),
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
