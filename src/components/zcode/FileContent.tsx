'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Check, ChevronDown, ChevronRight, FileText, File } from 'lucide-react';
import type { FileReadInput, FileReadResult } from '@/types/agent';

interface FileContentProps {
  input: FileReadInput;
  result?: FileReadResult;
  status: 'running' | 'completed' | 'error';
}

function getLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    ts: 'typescript', tsx: 'tsx', js: 'javascript', jsx: 'jsx',
    py: 'python', rb: 'ruby', go: 'go', rs: 'rust', java: 'java',
    css: 'css', scss: 'scss', html: 'html', json: 'json', yaml: 'yaml',
    yml: 'yaml', md: 'markdown', sql: 'sql', sh: 'bash', bash: 'bash',
    toml: 'toml', xml: 'xml', graphql: 'graphql', prisma: 'prisma',
  };
  return langMap[ext] || 'text';
}

export function FileContent({ input, result, status }: FileContentProps) {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = result?.content ? result.content.split('\n') : [];
  const startLine = input.offset ?? 1;
  const lang = getLanguage(input.filepath);
  const filename = input.filepath.split('/').pop() || input.filepath;

  return (
    <div className="my-1 border border-white/5 rounded-lg overflow-hidden bg-[#0d0d12]">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="w-6 h-6 rounded-md border border-sky-400/20 bg-sky-400/5 flex items-center justify-center shrink-0">
          <FileText className="h-3.5 w-3.5 text-sky-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-sky-400">Read</span>
            {status === 'running' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#4488ff]/20 text-[#4488ff] animate-pulse">
                reading
              </Badge>
            )}
            {status === 'completed' && (
              <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-[#00ff88]/20 text-[#00ff88]">
                done
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-gray-500 truncate mt-0.5 font-mono">
            {input.filepath}
            {input.limit && <span className="ml-2 text-gray-600">lines {startLine}–{startLine + input.limit - 1}</span>}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {status === 'completed' && lines.length > 0 && (
            <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-500 font-mono">
              {lines.length}L
            </Badge>
          )}
          {expanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-500" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-500" />}
        </div>
      </button>

      {/* Content */}
      <AnimatePresence>
        {expanded && result?.content && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5">
              {/* File header bar */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-black/20 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <File className="h-3 w-3 text-gray-500" />
                  <span className="text-[10px] text-gray-400 font-mono">{filename}</span>
                  <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-600 font-mono">
                    {lang}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopy(result.content);
                  }}
                  className="h-6 px-1.5 text-gray-500 hover:text-white hover:bg-white/5"
                >
                  {copied ? <Check className="h-3 w-3 text-[#00ff88]" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>

              {/* File content with line numbers (cat -n format) */}
              <div className="max-h-80 overflow-y-auto font-mono text-[11px] leading-[1.65]">
                {lines.map((line, i) => {
                  const lineNum = startLine + i;
                  return (
                    <div
                      key={i}
                      className="flex hover:bg-white/[0.02] transition-colors group"
                    >
                      <span className="inline-block w-12 shrink-0 text-right pr-4 text-gray-600 select-none text-[10px] leading-[1.65] pt-px">
                        {lineNum}
                      </span>
                      <pre className="flex-1 text-gray-300 whitespace-pre-wrap break-all pr-3">
                        <span className="text-transparent select-none peer">{' '}</span>
                        {line || ' '}
                      </pre>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
