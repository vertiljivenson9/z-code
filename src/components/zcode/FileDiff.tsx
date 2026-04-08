'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Check, ChevronDown, ChevronRight, FilePlus, FileEdit } from 'lucide-react';
import type { FileEditInput, FileEditResult, FileWriteInput, FileWriteResult } from '@/types/agent';

// Simple unified diff renderer
function computeDiff(oldStr: string, newStr: string): Array<{ type: 'equal' | 'add' | 'remove'; line: string }> {
  const oldLines = oldStr.split('\n');
  const newLines = newStr.split('\n');
  const diff: Array<{ type: 'equal' | 'add' | 'remove'; line: string }> = [];

  // Simple line-by-line diff (for display purposes)
  let i = 0;
  let j = 0;
  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      diff.push({ type: 'equal', line: oldLines[i] });
      i++;
      j++;
    } else if (i < oldLines.length) {
      diff.push({ type: 'remove', line: oldLines[i] });
      i++;
    }
    if (j < newLines.length && (i >= oldLines.length || oldLines[i] !== newLines[j])) {
      diff.push({ type: 'add', line: newLines[j] });
      j++;
    }
  }

  return diff;
}

interface FileEditProps {
  input: FileEditInput;
  result?: FileEditResult;
  status: 'running' | 'completed' | 'error';
}

export function FileEdit({ input, result, status }: FileEditProps) {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const diff = useMemo(
    () => computeDiff(input.old_string, input.new_string),
    [input.old_string, input.new_string]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(input.new_string);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filename = input.filepath.split('/').pop() || input.filepath;

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-amber-400/20 bg-amber-400/5 flex items-center justify-center shrink-0">
          <FileEdit className="h-3.5 w-3.5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-amber-400">Edit</span>
            {status === 'completed' && result && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                {result.replacements} repl.
              </Badge>
            )}
            {status === 'error' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#ff4444]/20 text-[#ff4444]">
                failed
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.filepath}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      {/* Diff content */}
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
              {/* File header */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-black/20 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <FileEdit className="h-3 w-3 text-gray-500" />
                  <span className="text-[10px] text-gray-400 font-mono">{filename}</span>
                  {input.replace_all && (
                    <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-600">
                      replace_all
                    </Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); handleCopy(); }}
                  className="h-6 px-1.5 text-gray-500 hover:text-white hover:bg-white/5"
                >
                  {copied ? <Check className="h-3 w-3 text-[#00ff88]" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>

              {/* Diff display */}
              <div className="max-h-64 overflow-y-auto font-mono text-[11px] leading-[1.6]">
                {diff.map((d, i) => (
                  <div
                    key={i}
                    className={`flex ${
                      d.type === 'add'
                        ? 'bg-[#00ff88]/10 border-l-2 border-[#00ff88]/40'
                        : d.type === 'remove'
                          ? 'bg-[#ff4444]/10 border-l-2 border-[#ff4444]/40'
                          : 'border-l-2 border-transparent'
                    }`}
                  >
                    <span className={`inline-block w-5 shrink-0 text-center select-none ${
                      d.type === 'add' ? 'text-[#00ff88]' : d.type === 'remove' ? 'text-[#ff4444]' : 'text-gray-700'
                    }`}>
                      {d.type === 'add' ? '+' : d.type === 'remove' ? '−' : ' '}
                    </span>
                    <pre className={`flex-1 whitespace-pre-wrap break-all pr-3 ${
                      d.type === 'add' ? 'text-[#66ffaa]' : d.type === 'remove' ? 'text-[#ff8888] line-through' : 'text-gray-400'
                    }`}>
                      {d.line || ' '}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FileWriteProps {
  input: FileWriteInput;
  result?: FileWriteResult;
  status: 'running' | 'completed' | 'error';
}

export function FileWrite({ input, result, status }: FileWriteProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(input.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filename = input.filepath.split('/').pop() || input.filepath;
  const lineCount = input.content.split('\n').length;

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-teal-400/20 bg-teal-400/5 flex items-center justify-center shrink-0">
          <FilePlus className="h-3.5 w-3.5 text-teal-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-teal-400">Write</span>
            {status === 'completed' && result && (
              <Badge
                variant="outline"
                className={`h-4 text-[9px] px-1.5 ${
                  result.created
                    ? 'border-[#00ff88]/20 text-[#00ff88]'
                    : 'border-amber-400/20 text-amber-400'
                }`}
              >
                {result.created ? 'created' : 'updated'}
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.filepath}
            <span className="ml-2 text-gray-600">{lineCount} lines</span>
            {result && (
              <span className="ml-2 text-gray-600">({(result.size / 1024).toFixed(1)}KB)</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      {/* Preview content */}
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
              <div className="flex items-center justify-between px-3 py-1.5 bg-black/20 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <FilePlus className="h-3 w-3 text-gray-500" />
                  <span className="text-[10px] text-gray-400 font-mono">{filename}</span>
                  <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-600 font-mono">
                    preview
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); handleCopy(); }}
                  className="h-6 px-1.5 text-gray-500 hover:text-white hover:bg-white/5"
                >
                  {copied ? <Check className="h-3 w-3 text-[#00ff88]" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>
              <pre className="px-3 py-2 text-[11px] text-gray-400 font-mono leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap break-all">
                {input.content.slice(0, 3000)}
                {input.content.length > 3000 && '\n... (truncated)'}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
