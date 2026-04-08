'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  Bot,
  Code2,
  Send,
  Copy,
  Check,
  Trash2,
  Zap,
  Terminal,
  MessageSquare,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Search,
  Globe,
  Brain,
  Bot as BotIcon,
  ToggleLeft,
  ToggleRight,
  X,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTheme } from 'next-themes';

// --- Types ---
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
}

interface SuggestionCard {
  icon: React.ReactNode;
  title: string;
  description: string;
  prompt: string;
  toolHint?: string;
}

// --- Helpers ---
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const suggestions: SuggestionCard[] = [
  {
    icon: <Search className="h-5 w-5 text-[#00ff88]" />,
    title: 'Search & Research',
    description: 'The agent searches the web to find answers',
    prompt: 'Search the web for the latest AI coding tools in 2026 and tell me which ones are worth using',
    toolHint: 'Will use: web_search',
  },
  {
    icon: <Globe className="h-5 w-5 text-[#00ff88]" />,
    title: 'Fetch & Analyze',
    description: 'The agent reads web pages and analyzes content',
    prompt: 'Go to https://github.com/anthropics/claude-code and tell me what the latest release notes say',
    toolHint: 'Will use: web_fetch',
  },
  {
    icon: <Brain className="h-5 w-5 text-[#00ff88]" />,
    title: 'Think & Solve',
    description: 'The agent reasons step by step before answering',
    prompt: 'I need to build a real-time chat application. Think step by step about the architecture and give me a complete plan with technology choices.',
    toolHint: 'Will use: think → plan',
  },
];

// --- Tool Call Display (Claude Code style) ---
function ToolCallBlock({ toolCall }: { toolCall: ToolCallInfo }) {
  const [expanded, setExpanded] = useState(false);

  const toolIcons: Record<string, React.ReactNode> = {
    web_search: <Search className="h-3.5 w-3.5" />,
    web_fetch: <Globe className="h-3.5 w-3.5" />,
    think: <Brain className="h-3.5 w-3.5" />,
  };

  const toolLabels: Record<string, string> = {
    web_search: 'Searching the web',
    web_fetch: 'Fetching web page',
    think: 'Thinking',
  };

  const toolColors: Record<string, string> = {
    web_search: 'text-blue-400 border-blue-400/20 bg-blue-400/5',
    web_fetch: 'text-amber-400 border-amber-400/20 bg-amber-400/5',
    think: 'text-purple-400 border-purple-400/20 bg-purple-400/5',
  };

  const icon = toolIcons[toolCall.name] || <Terminal className="h-3.5 w-3.5" />;
  const label = toolLabels[toolCall.name] || toolCall.name;
  const color = toolColors[toolCall.name] || 'text-gray-400 border-gray-400/20 bg-gray-400/5';

  let parsedResult: any = {};
  try {
    parsedResult = JSON.parse(toolCall.result);
  } catch {}

  const isThink = toolCall.name === 'think';

  return (
    <div className="my-2 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      {/* Tool header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${color}`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${color.split(' ')[0]}`}>{label}</span>
            <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-500 font-mono">
              {toolCall.name}
            </Badge>
          </div>
          {toolCall.name === 'web_search' && toolCall.input?.query && (
            <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
              &quot;{toolCall.input.query}&quot;
            </p>
          )}
          {toolCall.name === 'web_fetch' && toolCall.input?.url && (
            <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
              {toolCall.input.url}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
            done
          </Badge>
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      {/* Expanded result */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 border-t border-white/5">
              {/* Think tool: show reasoning */}
              {isThink && parsedResult.reasoning && (
                <div className="mt-2">
                  <p className="text-[10px] uppercase tracking-wider text-purple-400/60 mb-1.5 font-semibold">Reasoning</p>
                  <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{parsedResult.reasoning}</p>
                  {parsedResult.plan && (
                    <>
                      <p className="text-[10px] uppercase tracking-wider text-purple-400/60 mb-1.5 mt-3 font-semibold">Plan</p>
                      <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{parsedResult.plan}</p>
                    </>
                  )}
                </div>
              )}

              {/* Web search: show results */}
              {toolCall.name === 'web_search' && parsedResult.results && (
                <div className="mt-2 space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-blue-400/60 font-semibold">
                    {parsedResult.results.length} results
                  </p>
                  {parsedResult.results.slice(0, 5).map((r: any, i: number) => (
                    <div key={i} className="flex gap-2 text-xs">
                      <span className="text-gray-600 shrink-0 w-4 text-right">{r.position}.</span>
                      <div className="min-w-0">
                        <p className="text-gray-300 truncate">{r.title}</p>
                        <p className="text-gray-600 truncate text-[11px]">{r.snippet}</p>
                        <p className="text-blue-400/50 text-[10px] font-mono truncate">{r.url}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Web fetch: show content preview */}
              {toolCall.name === 'web_fetch' && (
                <div className="mt-2">
                  {parsedResult.title && (
                    <p className="text-xs text-amber-400 font-medium mb-1">{parsedResult.title}</p>
                  )}
                  <p className="text-[11px] text-gray-500 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {(parsedResult.content || '').slice(0, 2000)}
                    {(parsedResult.content || '').length > 2000 && '...'}
                  </p>
                </div>
              )}

              {/* Raw JSON fallback */}
              {!isThink && toolCall.name !== 'web_search' && toolCall.name !== 'web_fetch' && (
                <pre className="mt-2 text-[11px] text-gray-500 bg-black/30 rounded p-2 overflow-x-auto max-h-48 font-mono">
                  {toolCall.result.slice(0, 1000)}
                </pre>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Code Block Component ---
function CodeBlock({ language, children }: { language: string; children: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper group">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/5">
        <span className="text-xs font-mono text-gray-500 uppercase">{language || 'code'}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-6 px-2 text-gray-500 hover:text-white hover:bg-white/5"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#00ff88]" /> : <Copy className="h-3.5 w-3.5" />}
          <span className="text-[10px] ml-1">{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        customStyle={{
          background: '#0d1117',
          margin: 0,
          padding: '16px',
          fontSize: '13px',
          lineHeight: '1.6',
          borderRadius: '0 0 8px 8px',
        }}
        showLineNumbers={false}
        wrapLongLines={true}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
}

// --- Markdown Renderer ---
function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            if (match) {
              return <CodeBlock language={match[1]}>{codeString}</CodeBlock>;
            }
            return <code className={className} {...props}>{children}</code>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// --- Message Bubble ---
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex gap-3 px-4 py-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback
          className={
            isUser
              ? 'bg-[#1a1a2e] text-[#7c6cff] text-xs font-semibold border border-[#7c6cff]/20'
              : 'bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20'
          }
        >
          {isUser ? 'U' : <Bot className="h-3.5 w-3.5" />}
        </AvatarFallback>
      </Avatar>

      <div className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Tool calls shown before assistant text (Claude Code pattern) */}
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="mb-2 w-full max-w-full">
            {message.toolCalls.map((tc) => (
              <ToolCallBlock key={tc.id} toolCall={tc} />
            ))}
          </div>
        )}

        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-[#1a1a2e] text-gray-200 border border-[#7c6cff]/10 rounded-tr-sm'
              : 'bg-[#111118] text-gray-300 border border-white/5 rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>
        <span className="text-[10px] text-gray-600 mt-1 px-1">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}

// --- Typing Indicator ---
function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex gap-3 px-4 py-3"
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20">
          <Bot className="h-3.5 w-3.5" />
        </AvatarFallback>
      </Avatar>
      <div className="bg-[#111118] border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span className="text-xs text-gray-500">Agent is thinking...</span>
        </div>
      </div>
    </motion.div>
  );
}

// --- Tool Execution Animation ---
function ToolExecutingAnimation({ toolNames }: { toolNames: string[] }) {
  const toolLabels: Record<string, string> = {
    web_search: 'Searching the web...',
    web_fetch: 'Fetching page...',
    think: 'Reasoning...',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex gap-3 px-4 py-2"
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20 animate-pulse">
          <BotIcon className="h-3.5 w-3.5" />
        </AvatarFallback>
      </Avatar>
      <div className="space-y-1.5 py-1">
        {toolNames.map((name, i) => (
          <div key={`${name}-${i}`} className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border border-[#00ff88]/30 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <ArrowRight className="h-2.5 w-2.5 text-[#00ff88]" />
              </motion.div>
            </div>
            <span className="text-xs text-[#00ff88]/70">{toolLabels[name] || `Using ${name}...`}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// --- Welcome Screen ---
function WelcomeScreen({ onSuggestionClick, isProactive }: { onSuggestionClick: (prompt: string) => void; isProactive: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center flex-1 px-6 py-8"
    >
      {/* Logo */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-6 relative"
      >
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/20 flex items-center justify-center neon-glow">
          <Code2 className="h-10 w-10 text-[#00ff88]" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#0a0a0a] border border-[#00ff88]/30 flex items-center justify-center">
          <Sparkles className="h-3 w-3 text-[#00ff88]" />
        </div>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-3xl sm:text-4xl font-bold mb-2 neon-text-glow"
      >
        <span className="text-white">Z-</span><span className="text-[#00ff88]">Code</span>
      </motion.h1>

      <motion.p
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="text-sm text-gray-500 mb-2 text-center"
      >
        Agent Engine powered by Z.ai
      </motion.p>

      {/* Architecture badge */}
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="flex items-center gap-2 mb-8"
      >
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-[#00ff88]/20 text-[#00ff88]/60">
          Claude Code Architecture
        </Badge>
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-purple-400/20 text-purple-400/60">
          Agent Loop
        </Badge>
        <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-blue-400/20 text-blue-400/60">
          Tools: 3
        </Badge>
      </motion.div>

      {/* Feature flags display (from the leak!) */}
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="w-full max-w-md mb-6"
      >
        <div className="rounded-lg border border-white/5 bg-[#0d0d12] p-3">
          <div className="flex items-center gap-2 mb-2">
            <Terminal className="h-3.5 w-3.5 text-gray-500" />
            <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Active Features (from Claude Code leak)</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { flag: 'QUERY_ENGINE', active: true },
              { flag: 'TOOL_SYSTEM', active: true },
              { flag: 'WEB_SEARCH', active: true },
              { flag: 'THINK_TOOL', active: true },
              { flag: 'PROACTIVE', active: isProactive },
              { flag: 'KAIROS', active: false },
              { flag: 'COORDINATOR', active: false },
              { flag: 'MONITOR', active: false },
            ].map(({ flag, active }) => (
              <div key={flag} className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-[#00ff88]' : 'bg-gray-700'}`} />
                <span className={active ? 'text-gray-400' : 'text-gray-700'}>{flag}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Suggestion Cards */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="w-full max-w-md space-y-3"
      >
        {suggestions.map((suggestion, index) => (
          <motion.button
            key={suggestion.title}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.6 + index * 0.1 }}
            onClick={() => onSuggestionClick(suggestion.prompt)}
            className="w-full text-left group"
          >
            <Card className="bg-[#111118]/60 border-white/5 hover:border-[#00ff88]/20 hover:bg-[#111118]/80 transition-all duration-200 cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="shrink-0 w-9 h-9 rounded-lg bg-[#00ff88]/5 border border-[#00ff88]/10 flex items-center justify-center group-hover:border-[#00ff88]/20 group-hover:bg-[#00ff88]/10 transition-all duration-200">
                  {suggestion.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-200 group-hover:text-white transition-colors truncate">
                    {suggestion.title}
                  </p>
                  <p className="text-xs text-gray-600 truncate">{suggestion.description}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {suggestion.toolHint && (
                    <Badge variant="outline" className="h-4 text-[8px] px-1.5 border-white/5 text-gray-600">
                      {suggestion.toolHint}
                    </Badge>
                  )}
                  <ChevronDown className="h-4 w-4 text-gray-600 -rotate-90" />
                </div>
              </CardContent>
            </Card>
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}

// --- Main Page ---
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProactive, setIsProactive] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { theme, setTheme } = useTheme();
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      const scrollArea = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollArea) {
        scrollArea.scrollTop = scrollArea.scrollHeight;
      }
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeTools, scrollToBottom]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  // --- SEND MESSAGE (Agent Loop pattern) ---
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setActiveTools([]);
    if (inputRef.current) inputRef.current.style.height = 'auto';

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, { role: 'user', content: content.trim() }].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          mode: isProactive ? 'proactive' : 'standard',
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      // Parse SSE stream
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let buffer = '';
      let finalContent = '';
      let toolCallsData: ToolCallInfo[] = [];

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
              const parsed = JSON.parse(data);

              if (parsed.type === 'tool_calls') {
                // Claude Code pattern: Show tool execution animation
                setActiveTools(parsed.tools.map((t: ToolCallInfo) => t.name));
                toolCallsData = parsed.tools;
              }

              if (parsed.type === 'text') {
                // Clear tool animation, show final response
                setActiveTools([]);
                finalContent = parsed.content;
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }

      // Add assistant message with tool calls
      if (finalContent) {
        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: finalContent,
          timestamp: Date.now(),
          toolCalls: toolCallsData.length > 0 ? toolCallsData : undefined,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        const errorMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: `**Error:** ${(error as Error).message || 'Agent execution failed.'}`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } finally {
      setIsLoading(false);
      setActiveTools([]);
      abortControllerRef.current = null;
    }
  }, [messages, isLoading, isProactive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setActiveTools([]);
  };

  const stopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-dvh bg-[#0a0a0a] relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 grid-bg pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl safe-top">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/20 flex items-center justify-center">
            <Code2 className="h-4 w-4 text-[#00ff88]" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-none">
              Z-<span className="text-[#00ff88]">Code</span>
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] pulse-neon" />
              <span className="text-[10px] text-gray-500">Agent Engine Active</span>
              {isProactive && (
                <Badge className="h-3.5 text-[8px] px-1.5 bg-amber-400/10 text-amber-400 border-amber-400/20 hover:bg-amber-400/15">
                  PROACTIVE
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Proactive mode toggle */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsProactive(!isProactive)}
                  className={`h-8 gap-1.5 px-2 text-xs transition-all ${
                    isProactive
                      ? 'text-amber-400 bg-amber-400/5 hover:bg-amber-400/10'
                      : 'text-gray-600 hover:text-gray-400 hover:bg-white/5'
                  }`}
                >
                  {isProactive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                  <span className="hidden sm:inline">Proactive</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="text-xs">Agent works autonomously (like Claude Code KAIROS)</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Message count */}
          {hasMessages && (
            <Badge variant="secondary" className="h-6 text-[10px] bg-white/5 text-gray-400 border-white/5 hidden sm:flex">
              <MessageSquare className="h-3 w-3 mr-1" />
              {messages.length}
            </Badge>
          )}

          {/* Clear */}
          {hasMessages && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearChat}
                    className="h-8 w-8 p-0 text-gray-500 hover:text-red-400 hover:bg-red-400/5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom"><p className="text-xs">Clear</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative z-10 min-h-0">
        <AnimatePresence mode="wait">
          {!hasMessages && !isLoading ? (
            <WelcomeScreen
              onSuggestionClick={(prompt) => sendMessage(prompt)}
              isProactive={isProactive}
            />
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 min-h-0"
            >
              <ScrollArea className="h-full" ref={scrollRef}>
                <div className="max-w-3xl mx-auto py-4">
                  {messages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                  ))}

                  {/* Tool executing animation */}
                  {isLoading && activeTools.length > 0 && (
                    <ToolExecutingAnimation toolNames={activeTools} />
                  )}

                  {/* Typing indicator */}
                  {isLoading && activeTools.length === 0 && <TypingIndicator />}

                  <div className="h-4" />
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Input Area */}
      <div className="relative z-10 border-t border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl safe-bottom">
        <div className="max-w-3xl mx-auto px-4 py-3">
          {isLoading && (
            <div className="flex justify-center mb-2">
              <Button
                variant="outline"
                size="sm"
                onClick={stopGeneration}
                className="h-8 text-xs text-red-400 border-red-400/20 hover:bg-red-400/5"
              >
                <div className="w-2 h-2 rounded-full bg-red-400 mr-2" />
                Stop agent
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Ask the agent anything..."
                disabled={isLoading}
                rows={1}
                className="w-full resize-none rounded-xl bg-[#111118] border border-white/5 text-sm text-gray-200 placeholder-gray-600 px-4 py-3 focus:outline-none focus:border-[#00ff88]/30 focus:ring-1 focus:ring-[#00ff88]/10 transition-all duration-200 disabled:opacity-50 min-h-[44px] max-h-[120px]"
              />
            </div>
            <Button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="h-[44px] w-[44px] rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/20 text-[#00ff88] hover:bg-[#00ff88]/20 disabled:opacity-20 shrink-0 p-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>

          <div className="flex items-center justify-between mt-2 px-1">
            <p className="text-[10px] text-gray-700">
              Agent uses tools autonomously. Verify important information.
            </p>
            <div className="flex items-center gap-1 text-[10px] text-gray-700">
              <Clock className="h-3 w-3" />
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
