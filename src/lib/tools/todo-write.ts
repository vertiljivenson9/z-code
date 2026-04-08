// ============================================================
// TODO WRITE TOOL — Claude Code TodoWriteTool pattern
// Track tasks and progress like Claude Code
// ============================================================

import type { ToolDefinition, ToolUseContext, ToolResult, TodoItem } from './types';

export const TodoWriteTool: ToolDefinition = {
  name: 'TodoWrite',
  description: 'Create and update a todo list',
  prompt: `Create or update a todo list to track progress on multi-step tasks.

Each todo has:
- id: Unique identifier
- content: Description of the task
- status: 'pending', 'in_progress', or 'completed'
- priority: 'high', 'medium', or 'low'

Rules:
- Only ONE todo should be 'in_progress' at a time
- Mark tasks as completed immediately after finishing
- Remove tasks that are no longer relevant`,

  inputSchema: {
    type: 'object',
    properties: {
      todos: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            content: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed'] },
            priority: { type: 'string', enum: ['high', 'medium', 'low'] },
          },
          required: ['id', 'content', 'status'],
        },
        description: 'The updated todo list',
      },
    },
    required: ['todos'],
  },

  isConcurrencySafe: () => true,

  async execute(input, context): Promise<ToolResult> {
    const { todos } = input as { todos: TodoItem[] };
    if (!Array.isArray(todos)) return { success: false, error: 'todos must be an array' };

    context.setTodos?.(todos);
    context.todos = todos;

    const summary = {
      total: todos.length,
      pending: todos.filter(t => t.status === 'pending').length,
      in_progress: todos.filter(t => t.status === 'in_progress').length,
      completed: todos.filter(t => t.status === 'completed').length,
    };

    return {
      success: true,
      data: { type: 'todo_result', todos, summary },
    };
  },
};
