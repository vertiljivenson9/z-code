// ============================================================
// ASK USER QUESTION TOOL — Claude Code AskUserQuestionTool pattern
// ============================================================

import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

export const AskUserQuestionTool: ToolDefinition = {
  name: 'AskUser',
  description: 'Ask the user a question',
  prompt: `Ask the user a clarifying question when you need more information to proceed.
The question will be displayed to the user who can then respond.`,

  inputSchema: {
    type: 'object',
    properties: {
      question: { type: 'string', description: 'The question to ask the user' },
    },
    required: ['question'],
  },

  isConcurrencySafe: () => true,

  async execute(input): Promise<ToolResult> {
    return {
      success: true,
      data: {
        type: 'user_question',
        question: input.question,
        response: '[Waiting for user response]',
      },
    };
  },
};
