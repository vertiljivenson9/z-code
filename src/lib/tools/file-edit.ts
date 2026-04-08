// ============================================================
// FILE EDIT TOOL — Claude Code FileEditTool pattern
// Search and replace within files (old_string → new_string)
// ============================================================

import { stat, readFile, writeFile, mkdir } from 'fs/promises';
import * as path from 'path';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

function findActualString(fileContent: string, oldString: string): string | null {
  // Exact match first
  if (fileContent.includes(oldString)) return oldString;

  // Try with normalized whitespace
  const normalized = oldString.replace(/\r\n/g, '\n').replace(/\t/g, '  ');
  if (fileContent.includes(normalized)) return normalized;

  // Try trimming trailing whitespace per line
  const trimmed = normalized.split('\n').map(l => l.trimEnd()).join('\n');
  if (fileContent.includes(trimmed)) return trimmed;

  // Try with flexible indentation
  const lines = fileContent.split('\n');
  const searchLines = oldString.split('\n');
  for (let startIdx = 0; startIdx <= lines.length - searchLines.length; startIdx++) {
    let match = true;
    for (let i = 0; i < searchLines.length; i++) {
      if (lines[startIdx + i].trim() !== searchLines[i].trim()) {
        match = false;
        break;
      }
    }
    if (match) {
      return lines.slice(startIdx, startIdx + searchLines.length).join('\n');
    }
  }

  return null;
}

function generateEditPatch(oldContent: string, oldString: string, newString: string, replaceAll: boolean) {
  if (replaceAll) {
    const oldLines = oldString.split('\n');
    const newLines = newString.split('\n');
    const hunks: any[] = [];
    let searchFrom = 0;
    while (true) {
      const idx = oldContent.indexOf(oldString, searchFrom);
      if (idx === -1) break;
      hunks.push({
        type: 'change',
        file_path: '',
        oldStart: oldContent.substring(0, idx).split('\n').length + 1,
        newStart: oldContent.substring(0, idx).split('\n').length + 1,
        oldLines,
        newLines,
      });
      searchFrom = idx + oldString.length;
    }
    return hunks;
  }

  const idx = oldContent.indexOf(oldString);
  const beforeLine = oldContent.substring(0, idx).split('\n').length;
  return [{
    type: 'change',
    file_path: '',
    oldStart: beforeLine + 1,
    newStart: beforeLine + 1,
    oldLines: oldString.split('\n'),
    newLines: newString.split('\n'),
  }];
}

export const FileEditTool: ToolDefinition = {
  name: 'Edit',
  description: 'Edit files with search and replace',
  prompt: `Performs exact string replacements in files. This tool will make targeted edits to files.

CRITICAL RULES:
- You MUST read the file first before editing it
- old_string must match EXACTLY (including whitespace and indentation)
- The edit will fail if old_string is not found in the file
- If multiple matches exist and replace_all is false, the edit will fail
- Set replace_all to true to replace ALL occurrences
- After editing, the readFileState is updated to prevent stale edits

Usage:
- For targeted changes: provide enough context in old_string to be unique
- For global replacements: set replace_all to true
- For new file creation: use old_string as empty string ""`,

  inputSchema: {
    type: 'object',
    properties: {
      file_path: { type: 'string', description: 'The absolute path to the file to edit' },
      old_string: { type: 'string', description: 'The exact string to find and replace' },
      new_string: { type: 'string', description: 'The replacement string' },
      replace_all: { type: 'boolean', description: 'Replace all occurrences (default: false)' },
    },
    required: ['file_path', 'old_string', 'new_string'],
  },

  isConcurrencySafe: () => false,

  async execute(input, context): Promise<ToolResult> {
    const { file_path, old_string, new_string, replace_all = false } = input;
    const fullPath = path.resolve(file_path);

    try {
      // Check readFileState
      const readState = context.readFileState.get(fullPath);
      if (!readState || readState.isPartialView) {
        return { success: false, error: 'File has not been read yet. Read it first before editing.' };
      }

      let fileContent: string;
      try {
        const fileStat = await stat(fullPath);

        // Staleness check (Claude Code pattern)
        const currentMtime = Math.floor(fileStat.mtimeMs);
        if (currentMtime > readState.timestamp) {
          const actualContent = await readFile(fullPath, 'utf-8');
          if (actualContent !== readState.content) {
            return { success: false, error: 'File has been modified since read. Read it again before editing.' };
          }
        }

        fileContent = await readFile(fullPath, 'utf-8');
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          if (old_string === '') {
            // New file creation
            const dir = path.dirname(fullPath);
            await mkdir(dir, { recursive: true });
            await writeFile(fullPath, new_string, 'utf-8');
            const newStat = await stat(fullPath);
            context.readFileState.set(fullPath, { content: new_string, timestamp: Math.floor(newStat.mtimeMs) });
            return { success: true, data: { type: 'create', filePath: file_path, structuredPatch: [], originalFile: null, linesAdded: new_string.split('\n').length } };
          }
          return { success: false, error: `File does not exist: ${file_path}` };
        }
        throw error;
      }

      // Validate old_string matches
      const actualOld = findActualString(fileContent, old_string);
      if (!actualOld) {
        return { success: false, error: `String to replace not found in file.\nString: ${old_string.slice(0, 200)}${old_string.length > 200 ? '...' : ''}` };
      }

      // Check for multiple matches
      const matchCount = fileContent.split(actualOld).length - 1;
      if (matchCount > 1 && !replace_all) {
        return { success: false, error: `Found ${matchCount} matches but replace_all is false. Provide more context to uniquely identify the instance, or set replace_all to true.` };
      }

      // Apply edit
      let updatedContent: string;
      if (replace_all) {
        updatedContent = fileContent.split(actualOld).join(new_string);
      } else {
        updatedContent = fileContent.replace(actualOld, new_string);
      }

      await writeFile(fullPath, updatedContent, 'utf-8');

      // Update readFileState
      const newStat = await stat(fullPath);
      context.readFileState.set(fullPath, {
        content: updatedContent,
        timestamp: Math.floor(newStat.mtimeMs),
        isPartialView: false,
      });

      const patch = generateEditPatch(fileContent, actualOld, new_string, replace_all);

      return {
        success: true,
        data: {
          type: 'update',
          filePath: file_path,
          oldString: actualOld,
          newString,
          originalFile: fileContent,
          structuredPatch: patch,
          replaceAll: replace_all,
          linesChanged: matchCount,
        },
      };
    } catch (error: any) {
      return { success: false, error: `Edit failed: ${error.message}` };
    }
  },
};
