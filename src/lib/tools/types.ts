// ============================================================
// Z-CODE TOOL FRAMEWORK — Following Claude Code's Tool.ts pattern
// ============================================================

export interface FileReadState {
  content: string;
  timestamp: number;
  offset?: number;
  limit?: number;
  isPartialView?: boolean;
}

export interface ToolUseContext {
  cwd: string;
  readFileState: Map<string, FileReadState>;
  abortController?: AbortController;
  sessionId?: string;
  todos?: TodoItem[];
  setTodos?: (todos: TodoItem[]) => void;
}

export interface TodoItem {
  id: string;
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'high' | 'medium' | 'low';
}

export interface ToolDefinition {
  name: string;
  description: string;
  prompt: string;
  inputSchema: Record<string, any>;
  isConcurrencySafe?: (input: any) => boolean;
  isReadOnly?: boolean;
  execute: (input: any, context: ToolUseContext) => Promise<ToolResult>;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}

// Convert internal tool definitions to LLM function-calling format
export function toolToFunctionDef(tool: ToolDefinition) {
  return {
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.prompt || tool.description,
      parameters: tool.inputSchema,
    },
  };
}
