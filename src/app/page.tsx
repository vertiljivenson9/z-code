'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  Code2, Send, Copy, Check, Trash2, Terminal, Bot, ChevronDown, ChevronRight,
  Search, Globe, Brain, FileText, Edit3, FolderSearch, TerminalSquare, ListTodo,
  AlertCircle, CircleDot, ToggleLeft, ToggleRight, X, Clock, ArrowRight,
  File, FilePlus, FileEdit, List, CheckSquare, HelpCircle, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// === TYPES ===
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  toolCalls?: ToolCallInfo[];
}

interface ToolCallInfo {
  id: string;
  name: string;
  input: any;
  result: string;
  duration?: number;
  success?: boolean;
}

interface TodoItem {
  id: string;
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'high' | 'medium' | 'low';
}

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

// === TOOL CONFIG ===
const TOOL_CONFIG: Record<string, { icon: any; label: string; color: string }> = {
  Read: { icon: FileText, label: 'Reading file', color: 'text-cyan-400 border-cyan-400/20 bg-cyan-400/5' },
  Write: { icon: FilePlus, label: 'Writing file', color: 'text-emerald-400 border-emerald-400/20 bg-emerald-400/5' },
  Edit: { icon: FileEdit, label: 'Editing file', color: 'text-amber-400 border-amber-400/20 bg-amber-400/5' },
  Bash: { icon: TerminalSquare, label: 'Running command', color: 'text-red-400 border-red-400/20 bg-red-400/5' },
  Glob: { icon: FolderSearch, label: 'Searching files', color: 'text-violet-400 border-violet-400/20 bg-violet-400/5' },
  Grep: { icon: Search, label: 'Searching content', color: 'text-blue-400 border-blue-400/20 bg-blue-400/5' },
  web_search: { icon: Search, label: 'Searching the web', color: 'text-sky-400 border-sky-400/20 bg-sky-400/5' },
  web_fetch: { icon: Globe, label: 'Fetching page', color: 'text-orange-400 border-orange-400/20 bg-orange-400/5' },
  TodoWrite: { icon: ListTodo, label: 'Updating todos', color: 'text-yellow-400 border-yellow-400/20 bg-yellow-400/5' },
  TaskCreate: { icon: CircleDot, label: 'Creating task', color: 'text-teal-400 border-teal-400/20 bg-teal-400/5' },
  TaskList: { icon: List, label: 'Listing tasks', color: 'text-teal-400 border-teal-400/20 bg-teal-400/5' },
  TaskUpdate: { icon: CheckSquare, label: 'Updating task', color: 'text-teal-400 border-teal-400/20 bg-teal-400/5' },
  AskUser: { icon: HelpCircle, label: 'Asking question', color: 'text-pink-400 border-pink-400/20 bg-pink-400/5' },
};

// === TOOL RESULT RENDERERS ===

function TerminalOutput({ result }: { result: any }) {
  if (!result) return null;
  return (
    <div className="mt-2">
      <div className="bg-[#0c0c0c] rounded-md border border-white/5 overflow-hidden">
        {result.command && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#161b22] border-b border-white/5">
            <Terminal className="h-3 w-3 text-gray-500" />
            <code className="text-[11px] text-gray-400 font-mono flex-1 truncate">{result.command}</code>
            <CopyButton text={result.command} size="sm" />
          </div>
        )}
        {result.stdout && (
          <div className="px-3 py-2">
            <p className="text-[10px] text-gray-600 uppercase mb-1 font-semibold">stdout</p>
            <pre className="text-[11px] text-gray-300 font-mono whitespace-pre-wrap max-h-64 overflow-y-auto leading-relaxed">{result.stdout}</pre>
          </div>
        )}
        {result.stderr && (
          <div className="px-3 py-2 border-t border-white/5">
            <p className="text-[10px] text-red-400/60 uppercase mb-1 font-semibold">stderr</p>
            <pre className="text-[11px] text-red-300/70 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">{result.stderr}</pre>
          </div>
        )}
        {result.exitCode !== undefined && (
          <div className="flex items-center justify-between px-3 py-1.5 border-t border-white/5 bg-black/20">
            <Badge className={`h-4 text-[9px] ${result.exitCode === 0 ? 'bg-emerald-400/10 text-emerald-400' : 'bg-red-400/10 text-red-400'}`}>
              exit: {result.exitCode}
            </Badge>
            {result.duration && <span className="text-[9px] text-gray-600">{result.duration}ms</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function FileContentDisplay({ result }: { result: any }) {
  if (!result || result.type !== 'text') return null;
  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#161b22] rounded-t-md border border-white/5 border-b-0">
        <File className="h-3 w-3 text-gray-500" />
        <code className="text-[11px] text-gray-400 font-mono flex-1 truncate">{result.file_path}</code>
        <Badge variant="outline" className="h-4 text-[9px] border-white/10 text-gray-500">
          lines {result.startLine}-{result.startLine + result.numLines - 1} of {result.totalLines}
        </Badge>
      </div>
      <pre className="text-[11px] text-gray-300 font-mono bg-[#0c0c0c] rounded-b-md border border-white/5 border-t-0 p-2 overflow-x-auto max-h-72 overflow-y-auto leading-relaxed">{result.content}</pre>
    </div>
  );
}

function DiffDisplay({ result }: { result: any }) {
  if (!result) return null;
  const isCreate = result.type === 'create';
  const isEdit = result.type === 'update';
  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-1.5">
        {isCreate && <FilePlus className="h-3 w-3 text-emerald-400" />}
        {isEdit && <FileEdit className="h-3 w-3 text-amber-400" />}
        <code className="text-[11px] text-gray-400 font-mono">{result.filePath}</code>
        <Badge className={`h-4 text-[9px] ${isCreate ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>
          {isCreate ? 'created' : 'updated'}
        </Badge>
        {result.linesAdded !== undefined && (
          <span className="text-[9px] text-emerald-400/60">+{result.linesAdded}</span>
        )}
        {result.linesRemoved !== undefined && result.linesRemoved > 0 && (
          <span className="text-[9px] text-red-400/60">-{result.linesRemoved}</span>
        )}
      </div>
      {isEdit && result.structuredPatch && result.structuredPatch.length > 0 && (
        <div className="bg-[#0c0c0c] rounded border border-white/5 overflow-hidden max-h-48 overflow-y-auto">
          {result.structuredPatch.map((hunk: any, i: number) => (
            <div key={i} className="px-2 py-1">
              <p className="text-[9px] text-gray-600 font-mono mb-1">@@ -{hunk.oldStart},+{hunk.newStart} @@</p>
              {hunk.oldLines?.map((line: string, j: number) => (
                <div key={`old-${j}`} className="text-[11px] font-mono diff-removed-line px-1">- {line}</div>
              ))}
              {hunk.newLines?.map((line: string, j: number) => (
                <div key={`new-${j}`} className="text-[11px] font-mono diff-added-line px-1">+ {line}</div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SearchResultsDisplay({ result }: { result: any }) {
  if (!result || !result.results) return null;
  return (
    <div className="mt-2 space-y-1.5">
      <p className="text-[10px] text-gray-500">{result.count} results for &quot;{result.query}&quot;</p>
      {result.results.slice(0, 8).map((r: any, i: number) => (
        <div key={i} className="flex gap-2 text-xs p-1.5 rounded hover:bg-white/[0.02]">
          <span className="text-gray-600 shrink-0 w-4 text-right">{r.position}.</span>
          <div className="min-w-0">
            <p className="text-gray-300 truncate">{r.title}</p>
            <p className="text-gray-600 truncate text-[11px]">{r.snippet}</p>
            <p className="text-sky-400/50 text-[10px] font-mono truncate">{r.url}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function GrepResultsDisplay({ result }: { result: any }) {
  if (!result) return null;
  if (result.mode === 'files_with_matches') {
    return (
      <div className="mt-2">
        <p className="text-[10px] text-gray-500 mb-1">{result.count} files matched</p>
        <div className="max-h-32 overflow-y-auto space-y-0.5">
          {result.files.map((f: string, i: number) => (
            <p key={i} className="text-[11px] text-gray-400 font-mono truncate">{f}</p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="mt-2">
      <p className="text-[10px] text-gray-500 mb-1">{result.totalMatches} matches in {result.fileCount} files</p>
      <div className="bg-[#0c0c0c] rounded border border-white/5 overflow-hidden max-h-48 overflow-y-auto">
        {result.matches.slice(0, 30).map((m: any, i: number) => (
          <div key={i} className="px-2 py-0.5 text-[11px] font-mono border-b border-white/[0.02] last:border-0">
            <span className="text-gray-600">{m.file}:{m.line}</span>
            <span className="text-gray-300 ml-2">{m.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GlobResultsDisplay({ result }: { result: any }) {
  if (!result) return null;
  return (
    <div className="mt-2">
      <p className="text-[10px] text-gray-500 mb-1">{result.count} files matched &quot;{result.pattern}&quot;</p>
      <div className="max-h-32 overflow-y-auto">
        {result.files.slice(0, 50).map((f: string, i: number) => (
          <p key={i} className="text-[11px] text-gray-400 font-mono truncate">{f}</p>
        ))}
      </div>
    </div>
  );
}

function TodoDisplay({ result }: { result: any }) {
  if (!result || !result.todos) return null;
  const statusIcon: Record<string, string> = { pending: '○', in_progress: '◐', completed: '●' };
  const statusColor: Record<string, string> = { pending: 'text-gray-500', in_progress: 'text-yellow-400', completed: 'text-emerald-400' };
  return (
    <div className="mt-2 space-y-1">
      {result.todos.map((t: TodoItem, i: number) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className={`${statusColor[t.status]}`}>{statusIcon[t.status]}</span>
          <span className={t.status === 'completed' ? 'text-gray-600 line-through' : 'text-gray-400'}>{t.content}</span>
          <Badge variant="outline" className="h-3 text-[8px] px-1 border-white/5 text-gray-600 ml-auto">{t.priority}</Badge>
        </div>
      ))}
    </div>
  );
}

function CopyButton({ text, size = 'sm' }: { text: string; size?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button variant="ghost" size={size as any} onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="h-5 px-1.5 text-gray-600 hover:text-white hover:bg-white/5">
      {copied ? <Check className="h-3 w-3 text-[#00ff88]" /> : <Copy className="h-3 w-3" />}
    </Button>
  );
}

// === TOOL CALL BLOCK (Claude Code style) ===
function ToolCallBlock({ toolCall }: { toolCall: ToolCallInfo }) {
  const [expanded, setExpanded] = useState(false);
  const config = TOOL_CONFIG[toolCall.name] || { icon: Terminal, label: toolCall.name, color: 'text-gray-400 border-gray-400/20 bg-gray-400/5' };
  const Icon = config.icon;
  let parsedResult: any = {};
  try { parsedResult = JSON.parse(toolCall.result); } catch {}

  const isError = toolCall.success === false;

  return (
    <div className="my-1.5 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.02] transition-colors text-left">
        <div className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${config.color}`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-[11px] font-medium ${config.color.split(' ')[0]}`}>{config.label}</span>
            <Badge variant="outline" className="h-3.5 text-[9px] px-1 border-white/10 text-gray-600 font-mono">{toolCall.name}</Badge>
          </div>
          {toolCall.input?.file_path && <p className="text-[10px] text-gray-600 truncate mt-0.5 font-mono">{toolCall.input.file_path}</p>}
          {toolCall.input?.command && <p className="text-[10px] text-gray-600 truncate mt-0.5 font-mono">{toolCall.input.command.slice(0, 100)}</p>}
          {toolCall.input?.query && <p className="text-[10px] text-gray-600 truncate mt-0.5">&quot;{toolCall.input.query}&quot;</p>}
          {toolCall.input?.url && <p className="text-[10px] text-gray-600 truncate mt-0.5 font-mono">{toolCall.input.url}</p>}
          {toolCall.input?.pattern && <p className="text-[10px] text-gray-600 truncate mt-0.5 font-mono">/{toolCall.input.pattern}/</p>}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge className={`h-3.5 text-[9px] px-1.5 ${isError ? 'bg-red-400/10 text-red-400' : 'bg-emerald-400/10 text-emerald-400'}`}>
            {isError ? 'error' : 'done'}
          </Badge>
          {toolCall.duration && <span className="text-[9px] text-gray-600">{toolCall.duration}ms</span>}
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15 }} className="overflow-hidden">
            <div className="px-3 pb-3 border-t border-white/5">
              {/* Bash result */}
              {(toolCall.name === 'Bash' || parsedResult.type === 'bash_result') && <TerminalOutput result={parsedResult} />}
              {/* File read result */}
              {(toolCall.name === 'Read' || parsedResult.type === 'text') && <FileContentDisplay result={parsedResult} />}
              {/* Write/Edit diff */}
              {(toolCall.name === 'Write' || toolCall.name === 'Edit') && <DiffDisplay result={parsedResult} />}
              {/* Web search */}
              {(toolCall.name === 'web_search' || parsedResult.type === 'web_search') && <SearchResultsDisplay result={parsedResult} />}
              {/* Web fetch */}
              {toolCall.name === 'web_fetch' && parsedResult.content && (
                <div className="mt-2">
                  {parsedResult.title && <p className="text-xs text-orange-400 font-medium mb-1">{parsedResult.title}</p>}
                  <p className="text-[11px] text-gray-500 whitespace-pre-wrap max-h-48 overflow-y-auto">{String(parsedResult.content).slice(0, 3000)}</p>
                </div>
              )}
              {/* Grep */}
              {(toolCall.name === 'Grep' || parsedResult.type === 'grep_result') && <GrepResultsDisplay result={parsedResult} />}
              {/* Glob */}
              {(toolCall.name === 'Glob' || parsedResult.type === 'glob_result') && <GlobResultsDisplay result={parsedResult} />}
              {/* Todo */}
              {(toolCall.name === 'TodoWrite' || parsedResult.type === 'todo_result') && <TodoDisplay result={parsedResult} />}
              {/* Fallback */}
              {!['Bash','Read','Write','Edit','web_search','web_fetch','Grep','Glob','TodoWrite'].includes(toolCall.name) && parsedResult.type !== 'text' && parsedResult.type !== 'bash_result' && parsedResult.type !== 'grep_result' && parsedResult.type !== 'glob_result' && parsedResult.type !== 'todo_result' && (
                <pre className="mt-2 text-[11px] text-gray-500 bg-black/30 rounded p-2 overflow-x-auto max-h-48 font-mono">{toolCall.result.slice(0, 2000)}</pre>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// === CODE BLOCK ===
function CodeBlock({ language, children }: { language: string; children: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-block-wrapper group my-2">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/5">
        <span className="text-xs font-mono text-gray-500 uppercase">{language || 'code'}</span>
        <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(children); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
          className="h-6 px-2 text-gray-500 hover:text-white hover:bg-white/5">
          {copied ? <Check className="h-3.5 w-3.5 text-[#00ff88]" /> : <Copy className="h-3.5 w-3.5" />}
          <span className="text-[10px] ml-1">{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <SyntaxHighlighter language={language || 'text'} style={oneDark}
        customStyle={{ background: '#0d1117', margin: 0, padding: '16px', fontSize: '13px', lineHeight: '1.6', borderRadius: '0 0 8px 8px' }}
        showLineNumbers={false} wrapLongLines>{children}</SyntaxHighlighter>
    </div>
  );
}

// === MARKDOWN ===
function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || '');
          const code = String(children).replace(/\n$/, '');
          if (match) return <CodeBlock language={match[1]}>{code}</CodeBlock>;
          return <code className={className} {...props}>{children}</code>;
        },
      }}>{content}</ReactMarkdown>
    </div>
  );
}

// === MESSAGE BUBBLE ===
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
      className={`flex gap-3 px-4 py-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className={isUser ? 'bg-[#1a1a2e] text-[#7c6cff] text-xs font-semibold border border-[#7c6cff]/20' : 'bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20'}>
          {isUser ? 'U' : <Bot className="h-3.5 w-3.5" />}
        </AvatarFallback>
      </Avatar>
      <div className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="mb-2 w-full max-w-full">{message.toolCalls.map(tc => <ToolCallBlock key={tc.id} toolCall={tc} />)}</div>
        )}
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${isUser ? 'bg-[#1a1a2e] text-gray-200 border border-[#7c6cff]/10 rounded-tr-sm' : 'bg-[#111118] text-gray-300 border border-white/5 rounded-tl-sm'}`}>
          {isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <MarkdownRenderer content={message.content} />}
        </div>
        <span className="text-[10px] text-gray-600 mt-1 px-1">{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </motion.div>
  );
}

// === ANIMATIONS ===
function TypingIndicator() {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 px-4 py-3">
      <Avatar className="h-7 w-7 shrink-0 mt-1"><AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20"><Bot className="h-3.5 w-3.5" /></AvatarFallback></Avatar>
      <div className="bg-[#111118] border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span className="text-xs text-gray-500">Thinking...</span>
        </div>
      </div>
    </motion.div>
  );
}

function ToolExecutingAnimation({ tools }: { tools: Array<{ name: string; id: string }> }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 px-4 py-2">
      <Avatar className="h-7 w-7 shrink-0 mt-1"><AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20 animate-pulse"><Bot className="h-3.5 w-3.5" /></AvatarFallback></Avatar>
      <div className="space-y-1.5 py-1">
        {tools.map((t, i) => {
          const cfg = TOOL_CONFIG[t.name];
          const Icon = cfg?.icon || Terminal;
          return (
            <div key={`${t.id}-${i}`} className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border border-[#00ff88]/30 flex items-center justify-center">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}><ArrowRight className="h-2.5 w-2.5 text-[#00ff88]" /></motion.div>
              </div>
              <span className="text-xs text-[#00ff88]/70">{cfg?.label || `Using ${t.name}...`}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

// === WELCOME ===
function WelcomeScreen({ onSuggestionClick }: { onSuggestionClick: (p: string) => void }) {
  const suggestions = [
    { icon: <TerminalSquare className="h-5 w-5 text-red-400" />, title: 'Run Commands', desc: 'Execute terminal commands', prompt: 'Run `ls -la` in my project and show me the directory structure', hint: 'Bash' },
    { icon: <FileText className="h-5 w-5 text-cyan-400" />, title: 'Read & Analyze Code', desc: 'Read files and explain code', prompt: 'Read the package.json file and tell me what dependencies this project uses', hint: 'Read' },
    { icon: <Edit3 className="h-5 w-5 text-amber-400" />, title: 'Edit Files', desc: 'Modify code with precision', prompt: 'Read page.tsx and then edit it to add a new component import', hint: 'Read → Edit' },
    { icon: <Search className="h-5 w-5 text-sky-400" />, title: 'Search the Web', desc: 'Find current information', prompt: 'Search the web for Next.js 16 best practices in 2026', hint: 'web_search' },
    { icon: <FolderSearch className="h-5 w-5 text-violet-400" />, title: 'Explore Codebase', desc: 'Find files and patterns', prompt: 'Find all TypeScript files in this project that export a default function', hint: 'Glob + Grep' },
    { icon: <ListTodo className="h-5 w-5 text-yellow-400" />, title: 'Plan & Track', desc: 'Break down complex tasks', prompt: 'I need to build a REST API. Create a plan with todos for each step', hint: 'TodoWrite' },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center flex-1 px-4 py-6 overflow-y-auto">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1 }} className="mb-5 relative">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/20 flex items-center justify-center neon-glow">
          <Code2 className="h-8 w-8 text-[#00ff88]" />
        </div>
        <Zap className="h-4 w-4 text-[#00ff88] absolute -bottom-1 -right-1" />
      </motion.div>
      <motion.h1 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-2xl sm:text-3xl font-bold mb-1 neon-text-glow">
        <span className="text-white">Z-</span><span className="text-[#00ff88]">Code</span>
      </motion.h1>
      <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="text-xs text-gray-500 mb-4 text-center">
        Claude Code Architecture — {getTools().length} Tools — Unlimited Agent Rounds
      </motion.p>
      <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
        className="flex flex-wrap items-center justify-center gap-1.5 mb-5">
        {['Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep', 'web_search', 'web_fetch', 'TodoWrite', 'Tasks'].map(t => (
          <Badge key={t} variant="outline" className="text-[9px] px-1.5 py-0.5 border-[#00ff88]/15 text-[#00ff88]/50 font-mono">{t}</Badge>
        ))}
      </motion.div>
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="w-full max-w-md space-y-2">
        {suggestions.map((s, i) => (
          <motion.button key={s.title} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5 + i * 0.06 }} onClick={() => onSuggestionClick(s.prompt)} className="w-full text-left group">
            <Card className="bg-[#111118]/60 border-white/5 hover:border-[#00ff88]/20 hover:bg-[#111118]/80 transition-all cursor-pointer">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="shrink-0 w-8 h-8 rounded-lg bg-[#00ff88]/5 border border-[#00ff88]/10 flex items-center justify-center group-hover:bg-[#00ff88]/10 transition-all">{s.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-200 group-hover:text-white truncate">{s.title}</p>
                  <p className="text-[11px] text-gray-600 truncate">{s.desc}</p>
                </div>
                <Badge variant="outline" className="h-3.5 text-[8px] px-1 border-white/5 text-gray-600 shrink-0">{s.hint}</Badge>
              </CardContent>
            </Card>
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}

function getTools() {
  // This is just for the count display — actual tools are server-side
  return ['Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep', 'web_search', 'web_fetch', 'TodoWrite', 'TaskCreate', 'TaskList', 'TaskUpdate', 'AskUser'];
}

// === MAIN PAGE ===
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCoordinator, setIsCoordinator] = useState(false);
  const [activeTools, setActiveTools] = useState<Array<{ name: string; id: string }>>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      const el = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
      if (el) el.scrollTop = el.scrollHeight;
    }, 100);
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, activeTools, scrollToBottom]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;
    const userMsg: Message = { id: genId(), role: 'user', content: content.trim(), timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setActiveTools([]);
    if (inputRef.current) inputRef.current.style.height = 'auto';

    try {
      abortRef.current = new AbortController();
      const resp = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, { role: 'user', content: content.trim() }].map(m => ({ role: m.role, content: m.content })),
          mode: isCoordinator ? 'coordinator' : 'standard',
        }),
        signal: abortRef.current.signal,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      const reader = resp.body?.getReader();
      if (!reader) throw new Error('No stream');

      const decoder = new TextDecoder();
      let buffer = '';
      let finalText = '';
      let toolCallsData: ToolCallInfo[] = [];
      let eventBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          eventBuffer += line;
          if (line === '') {
            // Process complete event
            const eventMatch = eventBuffer.match(/^event:\s*(\w+)\ndata:\s*(.+)$/s);
            if (eventMatch) {
              const eventType = eventMatch[1];
              try {
                const data = JSON.parse(eventMatch[2]);
                if (eventType === 'tool_start') setActiveTools(prev => [...prev, { name: data.toolName, id: data.toolUseId }]);
                if (eventType === 'tool_result') setActiveTools(prev => prev.filter(t => t.id !== data.toolUseId));
                if (eventType === 'thinking') { /* show thinking */ }
                if (eventType === 'text') { finalText += data.content; }
                if (eventType === 'done') {
                  if (data.toolCalls) toolCallsData = data.toolCalls.map((tc: any) => ({
                    id: tc.id, name: tc.name, input: tc.input, result: tc.result, duration: tc.duration, success: tc.success,
                  }));
                }
              } catch {}
            }
            eventBuffer = '';
          }
        }
      }

      setActiveTools([]);
      if (finalText || toolCallsData.length > 0) {
        setMessages(prev => [...prev, {
          id: genId(), role: 'assistant', content: finalText || '(Tool calls completed)', timestamp: Date.now(),
          toolCalls: toolCallsData.length > 0 ? toolCallsData : undefined,
        }]);
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setMessages(prev => [...prev, { id: genId(), role: 'assistant', content: `**Error:** ${error.message}`, timestamp: Date.now() }]);
      }
    } finally { setIsLoading(false); setActiveTools([]); abortRef.current = null; }
  }, [messages, isLoading, isCoordinator]);

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input); };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } };
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setInput(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'; };
  const stop = () => abortRef.current?.abort();

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a] relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl safe-top">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/20 flex items-center justify-center">
            <Code2 className="h-4 w-4 text-[#00ff88]" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-none">Z-<span className="text-[#00ff88]">Code</span></h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] pulse-neon" />
              <span className="text-[10px] text-gray-500">{getTools().length} Tools Active</span>
              {isCoordinator && <Badge className="h-3.5 text-[8px] px-1.5 bg-amber-400/10 text-amber-400 border-amber-400/20">COORDINATOR</Badge>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <TooltipProvider><Tooltip><TooltipTrigger asChild>
            <Button variant="ghost" size="sm" onClick={() => setIsCoordinator(!isCoordinator)}
              className={`h-8 gap-1.5 px-2 text-xs ${isCoordinator ? 'text-amber-400 bg-amber-400/5' : 'text-gray-600 hover:text-gray-400'}`}>
              {isCoordinator ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
              <span className="hidden sm:inline">Coordinator</span>
            </Button>
          </TooltipTrigger><TooltipContent side="bottom"><p className="text-xs">Multi-agent orchestration</p></TooltipContent></Tooltip></TooltipProvider>
          {hasMessages && <Button variant="ghost" size="sm" onClick={() => setMessages([])} className="h-8 w-8 p-0 text-gray-500 hover:text-red-400 hover:bg-red-400/5"><Trash2 className="h-4 w-4" /></Button>}
        </div>
      </header>

      <main className="flex-1 flex flex-col relative z-10 min-h-0">
        <AnimatePresence mode="wait">
          {!hasMessages && !isLoading ? (
            <WelcomeScreen onSuggestionClick={p => sendMessage(p)} />
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 min-h-0">
              <ScrollArea className="h-full" ref={scrollRef}>
                <div className="max-w-3xl mx-auto py-4">
                  {messages.map(m => <MessageBubble key={m.id} message={m} />)}
                  {isLoading && activeTools.length > 0 && <ToolExecutingAnimation tools={activeTools} />}
                  {isLoading && activeTools.length === 0 && <TypingIndicator />}
                  <div className="h-4" />
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <div className="relative z-10 border-t border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl safe-bottom">
        <div className="max-w-3xl mx-auto px-4 py-3">
          {isLoading && (
            <div className="flex justify-center mb-2">
              <Button variant="outline" size="sm" onClick={stop} className="h-7 text-xs text-red-400 border-red-400/20 hover:bg-red-400/5">
                <div className="w-2 h-2 rounded-full bg-red-400 mr-2" /> Stop
              </Button>
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea ref={inputRef} value={input} onChange={handleInputChange} onKeyDown={handleKeyDown}
                placeholder="Ask the agent to read files, edit code, run commands..." disabled={isLoading} rows={1}
                className="w-full resize-none rounded-xl bg-[#111118] border border-white/5 text-sm text-gray-200 placeholder-gray-600 px-4 py-3 focus:outline-none focus:border-[#00ff88]/30 focus:ring-1 focus:ring-[#00ff88]/10 transition-all disabled:opacity-50 min-h-[44px] max-h-[120px]" />
            </div>
            <Button type="submit" disabled={!input.trim() || isLoading} className="h-[44px] w-[44px] rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/20 text-[#00ff88] hover:bg-[#00ff88]/20 disabled:opacity-20 shrink-0 p-0">
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <div className="flex items-center justify-between mt-1.5 px-1">
            <p className="text-[10px] text-gray-700">Read, Write, Edit, Bash, Glob, Grep, Search, Todo, Tasks — 50 rounds max</p>
            <span className="text-[10px] text-gray-700">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
