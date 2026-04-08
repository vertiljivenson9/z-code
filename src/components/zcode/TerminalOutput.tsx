'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Check, ChevronDown, ChevronRight, Terminal, Clock } from 'lucide-react';
import type { BashToolInput, BashToolResult } from '@/types/agent';

interface TerminalOutputProps {
  input: BashToolInput;
  result?: BashToolResult;
  status: 'running' | 'completed' | 'error';
  progress?: string;
}

export function TerminalOutput({ input, result, status, progress }: TerminalOutputProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exitCode = result?.exitCode ?? null;
  const hasStderr = result?.stderr && result.stderr.trim().length > 0;
  const duration = result
    ? `${((result as Record<string, unknown>)._duration as number | undefined)?.toFixed(1) || '—'}s`
    : null;

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-emerald-400/20 bg-emerald-400/5 flex items-center justify-center shrink-0">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-emerald-400">Bash</span>
            {status === 'running' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#4488ff]/20 text-[#4488ff] animate-pulse">
                running
              </Badge>
            )}
            {status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                done
              </Badge>
            )}
            {status === 'error' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#ff4444]/20 text-[#ff4444]">
                error
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.command}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {exitCode !== null && (
            <Badge
              variant="outline"
              className={`h-4 text-[9px] px-1.5 font-mono ${
                exitCode === 0
                  ? 'border-[#00ff88]/20 text-[#00ff88]'
                  : 'border-[#ff4444]/20 text-[#ff4444]'
              }`}
            >
              exit {exitCode}
            </Badge>
          )}
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      {/* Progress (running) */}
      <AnimatePresence>
        {status === 'running' && progress && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="px-3 py-2">
              <p className="text-[10px] text-[#4488ff]">{progress}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5">
              {/* Command display */}
              <div className="px-3 py-2 flex items-center justify-between bg-black/20">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-[10px] text-gray-600 shrink-0">$</span>
                  <code className="text-[11px] text-gray-400 font-mono truncate">
                    {input.command}
                  </code>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopy(input.command);
                  }}
                  className="h-6 px-1.5 shrink-0 text-gray-500 hover:text-white hover:bg-white/5"
                >
                  {copied ? <Check className="h-3 w-3 text-[#00ff88]" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>

              {/* Stdout */}
              {result?.stdout && (
                <div className="border-t border-white/5">
                  <div className="px-3 py-1 bg-black/10">
                    <span className="text-[9px] uppercase tracking-wider text-gray-600 font-semibold">stdout</span>
                  </div>
                  <pre className="px-3 py-2 text-[11px] text-gray-400 font-mono leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap break-all">
                    {result.stdout}
                  </pre>
                </div>
              )}

              {/* Stderr */}
              {hasStderr && (
                <div className="border-t border-[#ff4444]/10">
                  <div className="px-3 py-1 bg-[#ff4444]/5">
                    <span className="text-[9px] uppercase tracking-wider text-[#ff4444]/60 font-semibold">stderr</span>
                  </div>
                  <pre className="px-3 py-2 text-[11px] text-[#ff8888]/70 font-mono leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap break-all">
                    {result!.stderr}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
