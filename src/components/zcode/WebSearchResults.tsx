'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronRight, Search, Globe, ExternalLink } from 'lucide-react';
import type { WebSearchInput, WebSearchResult, WebFetchInput, WebFetchResult } from '@/types/agent';

// ============ WebSearchTool Display ============
interface WebSearchDisplayProps {
  input: WebSearchInput;
  result?: WebSearchResult;
  status: 'running' | 'completed' | 'error';
}

export function WebSearchDisplay({ input, result, status }: WebSearchDisplayProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-blue-400/20 bg-blue-400/5 flex items-center justify-center shrink-0">
          <Search className="h-3.5 w-3.5 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-blue-400">Web Search</span>
            {status === 'running' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#4488ff]/20 text-[#4488ff] animate-pulse">
                searching
              </Badge>
            )}
            {status === 'completed' && result && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                {result.results.length} results
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            &quot;{input.query}&quot;
          </p>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && result?.results && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 p-3 space-y-2 max-h-64 overflow-y-auto">
              {result.results.slice(0, 8).map((r, i) => (
                <div key={i} className="group cursor-pointer rounded-lg p-2 hover:bg-white/[0.03] transition-colors">
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] text-gray-600 shrink-0 w-4 text-right mt-0.5">{i + 1}.</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-gray-300 font-medium truncate group-hover:text-white transition-colors">
                        {r.title}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">{r.snippet}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <ExternalLink className="h-2.5 w-2.5 text-blue-400/50" />
                        <span className="text-[10px] text-blue-400/50 font-mono truncate">{r.url}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ WebFetchTool Display ============
interface WebFetchDisplayProps {
  input: WebFetchInput;
  result?: WebFetchResult;
  status: 'running' | 'completed' | 'error';
}

export function WebFetchDisplay({ input, result, status }: WebFetchDisplayProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-violet-400/20 bg-violet-400/5 flex items-center justify-center shrink-0">
          <Globe className="h-3.5 w-3.5 text-violet-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-violet-400">Fetch</span>
            {status === 'running' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#4488ff]/20 text-[#4488ff] animate-pulse">
                fetching
              </Badge>
            )}
            {status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                done
              </Badge>
            )}
            {status === 'error' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#ff4444]/20 text-[#ff4444]">
                failed
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.url}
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
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 p-3 max-h-64 overflow-y-auto">
              {result?.error ? (
                <p className="text-xs text-[#ff8888]">{result.error}</p>
              ) : result?.title && (
                <p className="text-sm text-violet-300 font-medium mb-2">{result.title}</p>
              )}
              <pre className="text-[11px] text-gray-400 leading-relaxed whitespace-pre-wrap break-all">
                {(result?.content || '').slice(0, 3000)}
                {(result?.content || '').length > 3000 && '\n... (truncated)'}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
