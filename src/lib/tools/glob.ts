// ============================================================
// GLOB TOOL — Claude Code GlobTool pattern
// Fast file pattern matching with recursive search
// ============================================================

import { readdir, stat } from 'fs/promises';
import * as path from 'path';
import { picomatch } from 'picomatch';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

async function globFiles(dir: string, pattern: string, depth: number = 20): Promise<string[]> {
  const results: string[] = [];
  const isMatch = picomatch(pattern, { dot: false, nocase: true });

  async function walk(currentDir: string, currentDepth: number) {
    if (currentDepth > depth) return;
    try {
      const entries = await readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.') && !pattern.includes('**/.*')) continue;
        if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '__pycache__' || entry.name === '.next') continue;
        const fullPath = path.join(currentDir, entry.name);
        const relativePath = fullPath;
        if (entry.isDirectory()) {
          if (isMatch(relativePath + '/')) results.push(relativePath);
          await walk(fullPath, currentDepth + 1);
        } else {
          if (isMatch(relativePath)) results.push(fullPath);
        }
      }
    } catch {}
  }

  await walk(dir, 0);
  return results.sort();
}

export const GlobTool: ToolDefinition = {
  name: 'Glob',
  description: 'Find files matching a glob pattern',
  prompt: `Fast file pattern matching tool. Returns file paths sorted by modification time.

Usage:
- Supports glob patterns like '**/*.ts', 'src/**/*.tsx', '*.json'
- Returns matching file paths
- Ignores node_modules, .git, __pycache__, .next by default
- Use this to discover project structure or find specific files`,

  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Glob pattern to match files (e.g. "**/*.ts")' },
      path: { type: 'string', description: 'Directory to search in (default: cwd)' },
    },
    required: ['pattern'],
  },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(input, context): Promise<ToolResult> {
    const { pattern, path: searchPath } = input;
    const dir = searchPath ? path.resolve(searchPath) : (context.cwd || '/home/z/my-project');

    try {
      const files = await globFiles(dir, pattern);
      return {
        success: true,
        data: {
          type: 'glob_result',
          pattern,
          path: dir,
          files,
          count: files.length,
        },
      };
    } catch (error: any) {
      return { success: false, error: `Glob failed: ${error.message}` };
    }
  },
};
