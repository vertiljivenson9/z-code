// ============================================================
// GREP TOOL — Claude Code GrepTool pattern
// Search file contents with regex support
// ============================================================

import { readFile, readdir, stat } from 'fs/promises';
import * as path from 'path';
import { picomatch } from 'picomatch';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

interface GrepMatch {
  file: string;
  line: number;
  column: number;
  text: string;
  contextBefore?: string;
  contextAfter?: string;
}

async function grepFiles(
  dir: string,
  regexStr: string,
  globPattern?: string,
  maxResults: number = 200
): Promise<{ matches: GrepMatch[]; fileCount: number; totalMatches: number }> {
  const matches: GrepMatch[] = [];
  let totalMatches = 0;
  let regex: RegExp;
  try {
    regex = new RegExp(regexStr, 'gi');
  } catch {
    return { matches: [], fileCount: 0, totalMatches: 0 };
  }

  const isGlobMatch = globPattern ? picomatch(globPattern, { dot: false, nocase: true }) : () => true;
  const skipDirs = new Set(['node_modules', '.git', '__pycache__', '.next', '.cache', 'dist', 'build']);

  async function walk(currentDir: string) {
    try {
      const entries = await readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.' && entry.name !== '.env')) continue;
        const fullPath = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          if (!skipDirs.has(entry.name)) await walk(fullPath);
          continue;
        }
        if (!isGlobMatch(fullPath)) continue;

        try {
          const content = await readFile(fullPath, 'utf-8');
          const lines = content.split('\n');
          let fileMatchCount = 0;
          for (let i = 0; i < lines.length; i++) {
            regex.lastIndex = 0;
            const match = regex.exec(lines[i]);
            if (match) {
              totalMatches++;
              fileMatchCount++;
              if (matches.length < maxResults) {
                matches.push({
                  file: fullPath,
                  line: i + 1,
                  column: match.index + 1,
                  text: lines[i],
                  contextBefore: i > 0 ? lines[i - 1] : undefined,
                  contextAfter: i < lines.length - 1 ? lines[i + 1] : undefined,
                });
              }
            }
          }
          if (fileMatchCount > 0 && matches.length >= maxResults) return;
        } catch {}
      }
    } catch {}
  }

  await walk(dir);
  const uniqueFiles = new Set(matches.map(m => m.file)).size;
  return { matches, fileCount: uniqueFiles, totalMatches };
}

export const GrepTool: ToolDefinition = {
  name: 'Grep',
  description: 'Search file contents with regex',
  prompt: `Search file contents using regular expressions. A powerful search tool built on ripgrep patterns.

Usage:
- pattern: Regular expression to search for
- path: Directory to search in (default: cwd)
- output_mode: 'content' (with line numbers and context) or 'files_with_matches' (paths only)
- glob: File pattern to filter (e.g. "*.ts")
- Returns up to 200 matches by default`,

  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Regular expression to search for' },
      path: { type: 'string', description: 'Directory to search in' },
      output_mode: { type: 'string', enum: ['content', 'files_with_matches', 'count'], description: 'Output format' },
      glob: { type: 'string', description: 'File pattern to filter (e.g. "*.ts")' },
    },
    required: ['pattern'],
  },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(input, context): Promise<ToolResult> {
    const { pattern, path: searchPath, output_mode = 'content', glob: globPattern } = input;
    const dir = searchPath ? path.resolve(searchPath) : (context.cwd || '/home/z/my-project');

    try {
      const result = await grepFiles(dir, pattern, globPattern);

      if (output_mode === 'files_with_matches') {
        const files = [...new Set(result.matches.map(m => m.file))];
        return { success: true, data: { type: 'grep_result', mode: 'files_with_matches', pattern, files, count: files.length } };
      }

      if (output_mode === 'count') {
        const fileCounts: Record<string, number> = {};
        for (const m of result.matches) {
          fileCounts[m.file] = (fileCounts[m.file] || 0) + 1;
        }
        return { success: true, data: { type: 'grep_result', mode: 'count', pattern, fileCounts, totalMatches: result.totalMatches } };
      }

      // content mode — default
      return {
        success: true,
        data: {
          type: 'grep_result',
          mode: 'content',
          pattern,
          matches: result.matches,
          fileCount: result.fileCount,
          totalMatches: result.totalMatches,
          truncated: result.totalMatches > result.matches.length,
        },
      };
    } catch (error: any) {
      return { success: false, error: `Grep failed: ${error.message}` };
    }
  },
};
