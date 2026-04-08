'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  ChatMessage,
  ToolCall,
  TodoItem,
  Worker,
  PermissionRequest,
  AgentStatus,
  AgentMode,
  SessionStats,
  SSEEventType,
} from '@/types/agent';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export interface UseAgentReturn {
  // State
  messages: ChatMessage[];
  status: AgentStatus;
  mode: AgentMode;
  activeTools: ToolCall[];
  todos: TodoItem[];
  workers: Worker[];
  permissionRequest: PermissionRequest | null;
  stats: SessionStats;
  streamingContent: string;

  // Actions
  sendMessage: (content: string) => void;
  respondToPermission: (approved: boolean) => void;
  abort: () => void;
  setMode: (mode: AgentMode) => void;
  clearChat: () => void;
}

export function useAgent(): UseAgentReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<AgentStatus>('idle');
  const [mode, setMode] = useState<AgentMode>('normal');
  const [activeTools, setActiveTools] = useState<ToolCall[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [permissionRequest, setPermissionRequest] = useState<PermissionRequest | null>(null);
  const [stats, setStats] = useState<SessionStats>({
    tokenCount: 0,
    toolUses: 0,
    messageCount: 0,
    startedAt: Date.now(),
  });
  const [streamingContent, setStreamingContent] = useState('');
  const [processing, setProcessing] = useState(false);
  const [messageQueue, setMessageQueue] = useState<string[]>([]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const permissionResolveRef = useRef<((approved: boolean) => void) | null>(null);

  // Process queued messages
  useEffect(() => {
    if (!processing && messageQueue.length > 0) {
      const nextMessage = messageQueue[0];
      setMessageQueue((prev) => prev.slice(1));
      processMessage(nextMessage);
    }
  }, [processing, messageQueue]);

  const processMessage = useCallback(async (content: string) => {
    setProcessing(true);
    setStatus('thinking');
    setStreamingContent('');
    setActiveTools([]);

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setStats((prev) => ({
      ...prev,
      messageCount: prev.messageCount + 1,
    }));

    let currentToolCalls: ToolCall[] = [];
    let currentAssistantContent = '';

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          mode,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') break;

            try {
              const parsed = JSON.parse(data) as { type: SSEEventType; data: Record<string, unknown> };

              switch (parsed.type) {
                case 'thinking':
                  setStatus('thinking');
                  break;

                case 'tool_start': {
                  setStatus('running');
                  const toolData = parsed.data as {
                    id: string;
                    name: string;
                    input: Record<string, unknown>;
                  };
                  const newTool: ToolCall = {
                    id: toolData.id || generateId(),
                    name: toolData.name,
                    input: toolData.input,
                    status: 'running',
                    startedAt: Date.now(),
                  };
                  currentToolCalls.push(newTool);
                  setActiveTools([...currentToolCalls]);
                  setStats((prev) => ({
                    ...prev,
                    toolUses: prev.toolUses + 1,
                  }));
                  break;
                }

                case 'tool_progress': {
                  const progressData = parsed.data as { id: string; progress: string };
                  currentToolCalls = currentToolCalls.map((t) =>
                    t.id === progressData.id ? { ...t, progress: progressData.progress } : t
                  );
                  setActiveTools([...currentToolCalls]);
                  break;
                }

                case 'tool_result': {
                  const resultData = parsed.data as {
                    id: string;
                    result?: string;
                    error?: string;
                  };
                  currentToolCalls = currentToolCalls.map((t) =>
                    t.id === resultData.id
                      ? {
                          ...t,
                          status: resultData.error ? 'error' : 'completed',
                          result: resultData.result,
                          error: resultData.error,
                          completedAt: Date.now(),
                        }
                      : t
                  );
                  setActiveTools([...currentToolCalls]);
                  break;
                }

                case 'text': {
                  const textData = parsed.data as { content: string };
                  currentAssistantContent = textData.content;
                  setStreamingContent(textData.content);
                  setStatus('running');
                  break;
                }

                case 'permission_request': {
                  const permData = parsed.data as PermissionRequest;
                  const permRequest = {
                    ...permData,
                    id: permData.id || generateId(),
                  };
                  setPermissionRequest(permRequest);
                  // Wait for user response
                  await new Promise<boolean>((resolve) => {
                    permissionResolveRef.current = resolve;
                  });
                  setPermissionRequest(null);
                  break;
                }

                case 'todo_update': {
                  const todoData = parsed.data as { todos: TodoItem[] };
                  if (todoData.todos) {
                    setTodos(todoData.todos);
                  }
                  break;
                }

                case 'worker_update': {
                  const workerData = parsed.data as { worker: Worker };
                  if (workerData.worker) {
                    setWorkers((prev) => {
                      const existing = prev.findIndex((w) => w.id === workerData.worker.id);
                      if (existing >= 0) {
                        const updated = [...prev];
                        updated[existing] = workerData.worker;
                        return updated;
                      }
                      return [...prev, workerData.worker];
                    });
                  }
                  break;
                }

                case 'usage': {
                  const usageData = parsed.data as { tokenCount: number };
                  if (usageData.tokenCount) {
                    setStats((prev) => ({
                      ...prev,
                      tokenCount: usageData.tokenCount,
                    }));
                  }
                  break;
                }

                case 'error': {
                  const errData = parsed.data as { message: string };
                  throw new Error(errData.message || 'Agent error');
                }

                case 'done':
                  break;
              }
            } catch (e) {
              if (e instanceof SyntaxError) {
                // Skip malformed JSON
                continue;
              }
              throw e;
            }
          }
        }
      }

      // Add final assistant message
      if (currentAssistantContent) {
        const assistantMessage: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: currentAssistantContent,
          timestamp: Date.now(),
          toolCalls: currentToolCalls.length > 0 ? currentToolCalls : undefined,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        const errorMessage: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: `**Error:** ${(error as Error).message || 'Agent execution failed.'}`,
          timestamp: Date.now(),
          toolCalls: currentToolCalls.length > 0 ? currentToolCalls : undefined,
        };
        setMessages((prev) => [...prev, errorMessage]);
        setStatus('error');
      }
    } finally {
      setStatus('idle');
      setActiveTools([]);
      setStreamingContent('');
      setProcessing(false);
      abortControllerRef.current = null;
    }
  }, [messages, mode]);

  const sendMessage = useCallback((content: string) => {
    if (processing) {
      setMessageQueue((prev) => [...prev, content]);
      return;
    }
    processMessage(content);
  }, [processing, processMessage]);

  const respondToPermission = useCallback((approved: boolean) => {
    if (permissionResolveRef.current) {
      permissionResolveRef.current(approved);
      permissionResolveRef.current = null;
    }
  }, []);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setTodos([]);
    setWorkers([]);
    setActiveTools([]);
    setStreamingContent('');
    setStats({
      tokenCount: 0,
      toolUses: 0,
      messageCount: 0,
      startedAt: Date.now(),
    });
    setStatus('idle');
  }, []);

  return {
    messages,
    status,
    mode,
    activeTools,
    todos,
    workers,
    permissionRequest,
    stats,
    streamingContent,
    sendMessage,
    respondToPermission,
    abort,
    setMode,
    clearChat,
  };
}
