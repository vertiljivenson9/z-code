'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import {
  Terminal,
  FileText,
  FilePlus,
  FileEdit,
  FolderSearch,
  FileSearch,
  Search,
  Globe,
  ListTodo,
  HelpCircle,
  Bot,
  Brain,
  Cpu,
  Loader2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import type { ToolCall } from '@/types/agent';
import { TerminalOutput } from './TerminalOutput';
import { FileContent } from './FileContent';
import { FileEdit, FileWrite } from './FileDiff';
import { GlobDisplay, GrepDisplay } from './SearchResults';
import { WebSearchDisplay, WebFetchDisplay } from './WebSearchResults';

// Map tool names to icons and colors
const toolConfig: Record<string, {
  icon: React.ReactNode;
  label: string;
  borderColor: string;
  bgColor: string;
  textColor: string;
}> = {
  BashTool: {
    icon: <Terminal className="h-3.5 w-3.5" />,
    label: 'Bash',
    borderColor: 'border-emerald-400/20',
    bgColor: 'bg-emerald-400/5',
    textColor: 'text-emerald-400',
  },
  FileReadTool: {
    icon: <FileText className="h-3.5 w-3.5" />,
    label: 'Read',
    borderColor: 'border-sky-400/20',
    bgColor: 'bg-sky-400/5',
    textColor: 'text-sky-400',
  },
  FileWriteTool: {
    icon: <FilePlus className="h-3.5 w-3.5" />,
    label: 'Write',
    borderColor: 'border-teal-400/20',
    bgColor: 'bg-teal-400/5',
    textColor: 'text-teal-400',
  },
  FileEditTool: {
    icon: <FileEdit className="h-3.5 w-3.5" />,
    label: 'Edit',
    borderColor: 'border-amber-400/20',
    bgColor: 'bg-amber-400/5',
    textColor: 'text-amber-400',
  },
  GlobTool: {
    icon: <FolderSearch className="h-3.5 w-3.5" />,
    label: 'Glob',
    borderColor: 'border-cyan-400/20',
    bgColor: 'bg-cyan-400/5',
    textColor: 'text-cyan-400',
  },
  GrepTool: {
    icon: <FileSearch className="h-3.5 w-3.5" />,
    label: 'Grep',
    borderColor: 'border-orange-400/20',
    bgColor: 'bg-orange-400/5',
    textColor: 'text-orange-400',
  },
  WebSearchTool: {
    icon: <Search className="h-3.5 w-3.5" />,
    label: 'Search',
    borderColor: 'border-blue-400/20',
    bgColor: 'bg-blue-400/5',
    textColor: 'text-blue-400',
  },
  WebFetchTool: {
    icon: <Globe className="h-3.5 w-3.5" />,
    label: 'Fetch',
    borderColor: 'border-violet-400/20',
    bgColor: 'bg-violet-400/5',
    textColor: 'text-violet-400',
  },
  TodoWriteTool: {
    icon: <ListTodo className="h-3.5 w-3.5" />,
    label: 'Todo',
    borderColor: 'border-[#00ff88]/20',
    bgColor: 'bg-[#00ff88]/5',
    textColor: 'text-[#00ff88]',
  },
  TodoReadTool: {
    icon: <ListTodo className="h-3.5 w-3.5" />,
    label: 'TodoRead',
    borderColor: 'border-gray-400/20',
    bgColor: 'bg-gray-400/5',
    textColor: 'text-gray-400',
  },
  AskUserQuestionTool: {
    icon: <HelpCircle className="h-3.5 w-3.5" />,
    label: 'Question',
    borderColor: 'border-pink-400/20',
    bgColor: 'bg-pink-400/5',
    textColor: 'text-pink-400',
  },
  AgentTool: {
    icon: <Bot className="h-3.5 w-3.5" />,
    label: 'Agent',
    borderColor: 'border-[#ff8800]/20',
    bgColor: 'bg-[#ff8800]/5',
    textColor: 'text-[#ff8800]',
  },
  ThinkTool: {
    icon: <Brain className="h-3.5 w-3.5" />,
    label: 'Think',
    borderColor: 'border-purple-400/20',
    bgColor: 'bg-purple-400/5',
    textColor: 'text-purple-400',
  },
};

// Generic fallback config
const defaultConfig = {
  icon: <Cpu className="h-3.5 w-3.5" />,
  label: 'Tool',
  borderColor: 'border-gray-400/20',
  bgColor: 'bg-gray-400/5',
  textColor: 'text-gray-400',
};

interface ToolCallBlockProps {
  toolCall: ToolCall;
}

export function ToolCallBlock({ toolCall }: ToolCallBlockProps) {
  const config = toolConfig[toolCall.name] || defaultConfig;
  const name = toolCall.name;

  // Specialized renderers for each tool type
  switch (name) {
    case 'BashTool':
      return (
        <TerminalOutput
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
          progress={toolCall.progress}
        />
      );

    case 'FileReadTool':
      return (
        <FileContent
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'FileEditTool':
      return (
        <FileEdit
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'FileWriteTool':
      return (
        <FileWrite
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'GlobTool':
      return (
        <GlobDisplay
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'GrepTool':
      return (
        <GrepDisplay
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'WebSearchTool':
      return (
        <WebSearchDisplay
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'WebFetchTool':
      return (
        <WebFetchDisplay
          input={toolCall.input as any}
          result={toolCall.result ? JSON.parse(toolCall.result) : undefined}
          status={toolCall.status}
        />
      );

    case 'AskUserQuestionTool':
      return <AskUserQuestionBlock toolCall={toolCall} />;

    case 'AgentTool':
      return <AgentToolBlock toolCall={toolCall} />;

    case 'ThinkTool':
      return <ThinkToolBlock toolCall={toolCall} />;

    default:
      return <GenericToolBlock toolCall={toolCall} config={config} />;
  }
}

// ============ AskUserQuestionTool ============
function AskUserQuestionBlock({ toolCall }: { toolCall: ToolCall }) {
  const config = toolConfig.AskUserQuestionTool;
  const [expanded, setExpanded] = React.useState(true);

  return (
    <div className="my-1 border border-pink-400/10 rounded-lg overflow-hidden bg-pink-400/[0.03]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className={`w-6 h-6 rounded-md border ${config.borderColor} ${config.bgColor} flex items-center justify-center shrink-0`}>
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${config.textColor}`}>{config.label}</span>
            {toolCall.status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">done</Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5">
            {(toolCall.input.question as string) || 'Question...'}
          </p>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="px-3 py-3">
              <p className="text-sm text-gray-300 mb-3">{toolCall.input.question as string}</p>
              {toolCall.input.options && Array.isArray(toolCall.input.options) && (
                <div className="space-y-1.5">
                  {(toolCall.input.options as string[]).map((opt, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 text-xs text-gray-400">
                      <span className="text-gray-600">{i + 1}.</span>
                      {opt}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ AgentTool (Sub-agent) ============
function AgentToolBlock({ toolCall }: { toolCall: ToolCall }) {
  const config = toolConfig.AgentTool;
  const [expanded, setExpanded] = React.useState(true);

  let parsedResult: any = {};
  try { parsedResult = JSON.parse(toolCall.result || '{}'); } catch {}

  return (
    <div className="my-1 border border-[#ff8800]/10 rounded-lg overflow-hidden bg-[#ff8800]/[0.03]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className={`w-6 h-6 rounded-md border ${config.borderColor} ${config.bgColor} flex items-center justify-center shrink-0`}>
          {toolCall.status === 'running' ? (
            <Loader2 className="h-3.5 w-3.5 text-[#ff8800] animate-spin" />
          ) : (
            config.icon
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${config.textColor}`}>
              {(toolCall.input.name as string) || 'Agent'}
            </span>
            <Badge
              variant="outline"
              className={`h-4 text-[9px] px-1.5 ${
                toolCall.status === 'running'
                  ? 'border-[#4488ff]/20 text-[#4488ff] animate-pulse'
                  : toolCall.status === 'completed'
                    ? 'border-[#00ff88]/20 text-[#00ff88]'
                    : 'border-[#ff4444]/20 text-[#ff4444]'
              }`}
            >
              {toolCall.status}
            </Badge>
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5">
            {(toolCall.input.task as string) || (toolCall.input.description as string) || 'Sub-agent task'}
          </p>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>
      <AnimatePresence>
        {expanded && parsedResult.result && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="px-3 py-3">
              <pre className="text-[11px] text-gray-400 font-mono whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                {parsedResult.result}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ ThinkTool ============
function ThinkToolBlock({ toolCall }: { toolCall: ToolCall }) {
  const config = toolConfig.ThinkTool;
  const [expanded, setExpanded] = React.useState(false);

  let parsedResult: any = {};
  try { parsedResult = JSON.parse(toolCall.result || '{}'); } catch {}

  return (
    <div className="my-1 border border-purple-400/10 rounded-lg overflow-hidden bg-purple-400/[0.03]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className={`w-6 h-6 rounded-md border ${config.borderColor} ${config.bgColor} flex items-center justify-center shrink-0`}>
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${config.textColor}`}>{config.label}</span>
            {toolCall.status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">done</Badge>
            )}
          </div>
          {parsedResult.reasoning && (
            <p className="text-[11px] text-gray-500 truncate mt-0.5">
              {parsedResult.reasoning.slice(0, 80)}...
            </p>
          )}
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="px-3 py-3 space-y-3 max-h-64 overflow-y-auto">
              {parsedResult.reasoning && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-purple-400/60 mb-1.5 font-semibold">Reasoning</p>
                  <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{parsedResult.reasoning}</p>
                </div>
              )}
              {parsedResult.plan && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-purple-400/60 mb-1.5 font-semibold">Plan</p>
                  <p className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">{parsedResult.plan}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ Generic Tool (fallback) ============
function GenericToolBlock({ toolCall, config }: { toolCall: ToolCall; config: typeof defaultConfig }) {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className={`w-6 h-6 rounded-md border ${config.borderColor} ${config.bgColor} flex items-center justify-center shrink-0 ${config.textColor}`}>
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${config.textColor}`}>{config.label}</span>
            <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-500 font-mono">
              {toolCall.name}
            </Badge>
            {toolCall.status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">done</Badge>
            )}
            {toolCall.status === 'running' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#4488ff]/20 text-[#4488ff] animate-pulse">running</Badge>
            )}
            {toolCall.status === 'error' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#ff4444]/20 text-[#ff4444]">error</Badge>
            )}
          </div>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="px-3 py-3 space-y-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-600 mb-1 font-semibold">Input</p>
                <pre className="text-[11px] text-gray-500 font-mono bg-black/20 rounded p-2 overflow-x-auto max-h-32">
                  {JSON.stringify(toolCall.input, null, 2).slice(0, 500)}
                </pre>
              </div>
              {toolCall.result && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-gray-600 mb-1 font-semibold">Result</p>
                  <pre className="text-[11px] text-gray-500 font-mono bg-black/20 rounded p-2 overflow-x-auto max-h-32 whitespace-pre-wrap">
                    {toolCall.result.slice(0, 1000)}
                  </pre>
                </div>
              )}
              {toolCall.error && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#ff4444]/60 mb-1 font-semibold">Error</p>
                  <p className="text-[11px] text-[#ff8888]">{toolCall.error}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
