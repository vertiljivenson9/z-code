// ============================================================
// TASK TOOLS — Claude Code TaskCreate/List/Update pattern
// Background tasks and task management
// ============================================================

import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

const taskStore = new Map<string, any[]>();

function getSessionTasks(sessionId: string): any[] {
  if (!taskStore.has(sessionId)) taskStore.set(sessionId, []);
  return taskStore.get(sessionId)!;
}

export const TaskCreateTool: ToolDefinition = {
  name: 'TaskCreate',
  description: 'Create a background task',
  prompt: `Create a new task. Tasks track work items separately from the main conversation.`,

  inputSchema: {
    type: 'object',
    properties: {
      description: { type: 'string', description: 'Task description' },
      priority: { type: 'string', enum: ['high', 'medium', 'low'] },
    },
    required: ['description'],
  },

  async execute(input, context): Promise<ToolResult> {
    const task = {
      id: `task-${Date.now().toString(36)}`,
      description: input.description,
      status: 'created',
      priority: input.priority || 'medium',
      createdAt: new Date().toISOString(),
    };
    const tasks = getSessionTasks(context.sessionId || 'default');
    tasks.push(task);
    return { success: true, data: { type: 'task_created', task } };
  },
};

export const TaskListTool: ToolDefinition = {
  name: 'TaskList',
  description: 'List all tasks',
  prompt: `List all tasks for the current session.`,

  inputSchema: { type: 'object', properties: {} },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(_, context): Promise<ToolResult> {
    const tasks = getSessionTasks(context.sessionId || 'default');
    return { success: true, data: { type: 'task_list', tasks, count: tasks.length } };
  },
};

export const TaskUpdateTool: ToolDefinition = {
  name: 'TaskUpdate',
  description: 'Update a task status',
  prompt: `Update an existing task's status or description.`,

  inputSchema: {
    type: 'object',
    properties: {
      task_id: { type: 'string' },
      status: { type: 'string', enum: ['created', 'in_progress', 'completed', 'failed'] },
      description: { type: 'string' },
    },
    required: ['task_id'],
  },

  async execute(input, context): Promise<ToolResult> {
    const tasks = getSessionTasks(context.sessionId || 'default');
    const task = tasks.find(t => t.id === input.task_id);
    if (!task) return { success: false, error: `Task not found: ${input.task_id}` };
    if (input.status) task.status = input.status;
    if (input.description) task.description = input.description;
    return { success: true, data: { type: 'task_updated', task } };
  },
};
