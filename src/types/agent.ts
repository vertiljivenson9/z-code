// ============================================
// Z-Code Agent Types — Claude Code Architecture
// ============================================

export type AgentStatus = 'idle' | 'thinking' | 'running' | 'error';
export type AgentMode = 'normal' | 'coordinator';
export type ToolStatus = 'pending' | 'running' | 'completed' | 'error';
export type TodoStatus = 'pending' | 'in_progress' | 'completed';
export type WorkerStatus = 'queued' | 'running' | 'completed' | 'failed';

// Supported tool names (matching Claude Code tool system)
export type ToolName =
  | 'BashTool'
  | 'FileReadTool'
  | 'FileWriteTool'
  | 'FileEditTool'
  | 'GlobTool'
  | 'GrepTool'
  | 'WebSearchTool'
  | 'WebFetchTool'
  | 'TodoWriteTool'
  | 'TodoReadTool'
  | 'AskUserQuestionTool'
  | 'AgentTool'
  | 'ThinkTool'
  | 'GenericTool';

// Tool call data structure
export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
  status: ToolStatus;
  result?: string;
  error?: string;
  duration?: number;
  startedAt?: number;
  completedAt?: number;
  progress?: string;
}

// Chat message
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  toolCalls?: ToolCall[];
  isStreaming?: boolean;
}

// Todo item from TodoWriteTool
export interface TodoItem {
  id: string;
  content: string;
  status: TodoStatus;
  priority?: 'high' | 'medium' | 'low';
}

// Worker in coordinator mode
export interface Worker {
  id: string;
  name: string;
  task: string;
  status: WorkerStatus;
  result?: string;
  error?: string;
  startedAt?: number;
  completedAt?: number;
}

// Permission request for dangerous operations
export interface PermissionRequest {
  id: string;
  toolName: string;
  description: string;
  input: Record<string, unknown>;
  riskLevel: 'low' | 'medium' | 'high';
}

// SSE event types from agent
export type SSEEventType =
  | 'thinking'
  | 'tool_start'
  | 'tool_progress'
  | 'tool_result'
  | 'text'
  | 'error'
  | 'done'
  | 'permission_request'
  | 'todo_update'
  | 'worker_update'
  | 'usage';

export interface SSEEvent {
  type: SSEEventType;
  data: Record<string, unknown>;
}

// Session stats
export interface SessionStats {
  tokenCount: number;
  toolUses: number;
  messageCount: number;
  startedAt: number;
}

// Tool-specific input types
export interface BashToolInput {
  command: string;
  timeout?: number;
  cwd?: string;
}

export interface BashToolResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface FileReadInput {
  filepath: string;
  offset?: number;
  limit?: number;
}

export interface FileReadResult {
  filepath: string;
  content: string;
  offset?: number;
  limit?: number;
  totalLines?: number;
}

export interface FileWriteInput {
  filepath: string;
  content: string;
}

export interface FileWriteResult {
  filepath: string;
  created: boolean;
  size: number;
}

export interface FileEditInput {
  filepath: string;
  old_string: string;
  new_string: string;
  replace_all?: boolean;
}

export interface FileEditResult {
  filepath: string;
  replacements: number;
}

export interface GlobToolInput {
  pattern: string;
  path?: string;
}

export interface GlobToolResult {
  pattern: string;
  matches: string[];
  count: number;
}

export interface GrepToolInput {
  pattern: string;
  path?: string;
  glob?: string;
  output_mode?: 'content' | 'files_with_matches' | 'count';
  context?: number;
}

export interface GrepToolResult {
  pattern: string;
  matches: GrepMatch[];
  totalMatches: number;
  fileCount: number;
}

export interface GrepMatch {
  file: string;
  line: number;
  content: string;
  contextBefore?: string[];
  contextAfter?: string[];
}

export interface WebSearchInput {
  query: string;
}

export interface WebSearchResult {
  query: string;
  results: Array<{
    title: string;
    snippet: string;
    url: string;
  }>;
}

export interface WebFetchInput {
  url: string;
}

export interface WebFetchResult {
  url: string;
  title?: string;
  content?: string;
  error?: string;
}

export interface TodoWriteInput {
  todos: TodoItem[];
}

export interface AskUserQuestionInput {
  question: string;
  options?: string[];
}

export interface AgentToolInput {
  name: string;
  task: string;
  description?: string;
}

export interface AgentToolResult {
  name: string;
  result: string;
  status: 'completed' | 'failed';
}
