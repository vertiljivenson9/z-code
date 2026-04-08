// ============================================================
// TOOL REGISTRY — All tools registered here (like Claude Code tools.ts)
// ============================================================

import type { ToolDefinition } from './types';
import { FileReadTool } from './file-read';
import { FileWriteTool } from './file-write';
import { FileEditTool } from './file-edit';
import { BashTool } from './bash';
import { GlobTool } from './glob';
import { GrepTool } from './grep';
import { TodoWriteTool } from './todo-write';
import { WebSearchTool, WebFetchTool } from './web';
import { AskUserQuestionTool } from './ask-user';
import { TaskCreateTool, TaskListTool, TaskUpdateTool } from './tasks';

// All available tools — matching Claude Code's 40+ tool ecosystem
export const ALL_TOOLS: ToolDefinition[] = [
  // File operations (core 3)
  FileReadTool,
  FileWriteTool,
  FileEditTool,

  // Shell execution
  BashTool,

  // Search & discovery
  GlobTool,
  GrepTool,

  // Web
  WebSearchTool,
  WebFetchTool,

  // Task management
  TodoWriteTool,
  TaskCreateTool,
  TaskListTool,
  TaskUpdateTool,

  // User interaction
  AskUserQuestionTool,
];

// Get all tools (like Claude Code's getTools())
export function getTools(): ToolDefinition[] {
  return ALL_TOOLS;
}

// Find tool by name (like Claude Code's findToolByName())
export function findToolByName(name: string): ToolDefinition | undefined {
  return ALL_TOOLS.find(t => t.name === name);
}

// Get read-only tools (safe for concurrent execution)
export function getReadOnlyTools(): ToolDefinition[] {
  return ALL_TOOLS.filter(t => t.isReadOnly);
}

// Convert all tools to LLM function definitions
export function getToolDefinitions() {
  return ALL_TOOLS.map(tool => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.prompt || tool.description,
      parameters: tool.inputSchema,
    },
  }));
}
