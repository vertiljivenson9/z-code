'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronRight, FolderSearch, FileSearch } from 'lucide-react';
import type { GlobToolInput, GlobToolResult, GrepToolInput, GrepToolResult } from '@/types/agent';

// ============ GlobTool Display ============
interface GlobDisplayProps {
  input: GlobToolInput;
  result?: GlobToolResult;
  status: 'running' | 'completed' | 'error';
}

export function GlobDisplay({ input, result, status }: GlobDisplayProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-cyan-400/20 bg-cyan-400/5 flex items-center justify-center shrink-0">
          <FolderSearch className="h-3.5 w-3.5 text-cyan-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-cyan-400">Glob</span>
            {status === 'completed' && result && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                {result.count} files
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.pattern}
          </p>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && result?.matches && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 max-h-48 overflow-y-auto">
              {result.matches.slice(0, 50).map((match, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-1 hover:bg-white/[0.02] transition-colors">
                  <span className="text-[10px] text-gray-600 w-6 text-right shrink-0">{i + 1}</span>
                  <span className="text-[11px] text-gray-400 font-mono truncate">{match}</span>
                </div>
              ))}
              {result.matches.length > 50 && (
                <div className="px-3 py-2 text-[10px] text-gray-600 text-center border-t border-white/5">
                  +{result.matches.length - 50} more files
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ GrepTool Display ============
interface GrepDisplayProps {
  input: GrepToolInput;
  result?: GrepToolResult;
  status: 'running' | 'completed' | 'error';
}

export function GrepDisplay({ input, result, status }: GrepDisplayProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-orange-400/20 bg-orange-400/5 flex items-center justify-center shrink-0">
          <FileSearch className="h-3.5 w-3.5 text-orange-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-orange-400">Grep</span>
            {status === 'completed' && result && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                {result.totalMatches} matches in {result.fileCount} files
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            &quot;{input.pattern}&quot;
            {input.path && <span className="ml-2 text-gray-600">in {input.path}</span>}
          </p>
        </div>
        <div className="shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && result?.matches && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 max-h-64 overflow-y-auto">
              {result.matches.slice(0, 30).map((match, i) => (
                <div key={`${match.file}-${match.line}-${i}`} className="border-b border-white/[0.03] last:border-0">
                  {/* Context before */}
                  {match.contextBefore?.map((line, ci) => (
                    <div key={`before-${ci}`} className="flex px-3 py-0.5 text-gray-600">
                      <span className="w-8 text-right text-[10px] pr-3 shrink-0 select-none font-mono">{match.line - match.contextBefore!.length + ci}</span>
                      <pre className="text-[11px] font-mono text-gray-600 whitespace-pre-wrap break-all">{line}</pre>
                    </div>
                  ))}
                  {/* Match line */}
                  <div className="flex px-3 py-0.5 bg-orange-400/5">
                    <span className="w-8 text-right text-[10px] pr-3 shrink-0 select-none font-mono text-orange-400/70">{match.line}</span>
                    <pre className="text-[11px] font-mono text-orange-300 whitespace-pre-wrap break-all">{highlightMatch(match.content, input.pattern)}</pre>
                  </div>
                  {/* Context after */}
                  {match.contextAfter?.map((line, ci) => (
                    <div key={`after-${ci}`} className="flex px-3 py-0.5 text-gray-600">
                      <span className="w-8 text-right text-[10px] pr-3 shrink-0 select-none font-mono">{match.line + 1 + ci}</span>
                      <pre className="text-[11px] font-mono text-gray-600 whitespace-pre-wrap break-all">{line}</pre>
                    </div>
                  ))}
                </div>
              ))}
              {result.matches.length > 30 && (
                <div className="px-3 py-2 text-[10px] text-gray-600 text-center border-t border-white/5">
                  +{result.matches.length - 30} more matches
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Highlight the matching text in the grep result
function highlightMatch(content: string, pattern: string): React.ReactNode {
  try {
    const regex = new RegExp(`(${escapeRegex(pattern)})`, 'gi');
    const parts = content.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <span key={i} className="text-orange-300 font-bold bg-orange-400/20 rounded px-0.5">
          {part}
        </span>
      ) : (
        part
      )
    );
  } catch {
    return content;
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
