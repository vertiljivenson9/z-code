// ============================================================
// FILE WRITE TOOL — Claude Code FileWriteTool pattern
// Creates or overwrites files with full content replacement
// ============================================================

import { writeFile, mkdir, stat, readFile } from 'fs/promises';
import * as path from 'path';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

function generateDiff(oldContent: string | null, newContent: string, filePath: string) {
  if (!oldContent) return [];
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');

  const hunks: Array<{ oldStart: number; newStart: number; oldLines: string[]; newLines: string[]; type: string }> = [];
  let i = 0, j = 0;

  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      i++; j++;
    } else {
      const oldStart = i + 1;
      const newStart = j + 1;
      const removed: string[] = [];
      const added: string[] = [];

      // Collect changes
      while (i < oldLines.length && (j >= newLines.length || oldLines[i] !== newLines[j])) {
        removed.push(oldLines[i]);
        i++;
      }
      while (j < newLines.length && (i >= oldLines.length || oldLines[i] !== newLines[j])) {
        added.push(newLines[j]);
        j++;
      }

      hunks.push({ oldStart, newStart, oldLines: removed, newLines: added, type: 'change' });
    }
  }
  return hunks;
}

export const FileWriteTool: ToolDefinition = {
  name: 'Write',
  description: 'Write a file to the local filesystem',
  prompt: `Write content to a file on the local filesystem. This tool will create the file if it doesn't exist, or overwrite it completely if it does.

CRITICAL RULES:
- This tool performs a complete file replacement, not a partial edit
- You MUST read the file first before writing to an existing file
- The file_path parameter must be an absolute path
- Parent directories will be created automatically if they don't exist
- After writing, the file content is tracked to prevent stale overwrites`,

  inputSchema: {
    type: 'object',
    properties: {
      file_path: { type: 'string', description: 'The absolute path to the file to write' },
      content: { type: 'string', description: 'The content to write to the file' },
    },
    required: ['file_path', 'content'],
  },

  isConcurrencySafe: () => false,

  async execute(input, context): Promise<ToolResult> {
    const { file_path, content } = input;
    const fullPath = path.resolve(file_path);

    try {
      const dir = path.dirname(fullPath);
      await mkdir(dir, { recursive: true });

      let oldContent: string | null = null;
      let isNew = true;

      try {
        const fileStat = await stat(fullPath);
        // Check readFileState — must have been read first
        const readState = context.readFileState.get(fullPath);
        if (!readState || readState.isPartialView) {
          return { success: false, error: 'File has not been read yet. Read it first before writing to it.' };
        }

        // Check if modified since last read (Claude Code pattern)
        const currentMtime = Math.floor(fileStat.mtimeMs);
        if (currentMtime > readState.timestamp) {
          // Double-check: compare actual content
          const actualContent = await readFile(fullPath, 'utf-8');
          if (actualContent !== readState.content) {
            return { success: false, error: 'File has been modified since read (by user or linter). Read it again before writing.' };
          }
        }

        oldContent = await readFile(fullPath, 'utf-8');
        isNew = false;
      } catch (error: any) {
        if (error.code !== 'ENOENT') throw error;
        // New file — OK
      }

      await writeFile(fullPath, content, 'utf-8');

      // Update readFileState (Claude Code pattern)
      const newStat = await stat(fullPath);
      context.readFileState.set(fullPath, {
        content,
        timestamp: Math.floor(newStat.mtimeMs),
        isPartialView: false,
      });

      const patch = generateDiff(oldContent, content, file_path);

      return {
        success: true,
        data: {
          type: isNew ? 'create' : 'update',
          filePath: file_path,
          structuredPatch: patch,
          originalFile: oldContent,
          linesAdded: content.split('\n').length,
          linesRemoved: oldContent ? oldContent.split('\n').length : 0,
        },
      };
    } catch (error: any) {
      return { success: false, error: `Failed to write file: ${error.message}` };
    }
  },
};
