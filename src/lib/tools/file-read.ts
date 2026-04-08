// ============================================================
// FILE READ TOOL — Claude Code FileReadTool pattern
// Reads files with line numbers, supports offset/limit, dedup
// ============================================================

import { readFile, stat, readdir, access } from 'fs/promises';
import * as path from 'path';
import type { ToolDefinition, ToolUseContext, ToolResult, FileReadState } from './types';

const MAX_LINES = 2000;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const BLOCKED_PATHS = new Set([
  '/dev/zero', '/dev/random', '/dev/urandom', '/dev/full',
  '/dev/stdin', '/dev/tty', '/dev/console', '/dev/stdout', '/dev/stderr',
]);

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico']);
const BINARY_EXTENSIONS = new Set([
  'exe', 'dll', 'so', 'dylib', 'bin', 'dat', 'pak', 'zip', 'tar', 'gz',
  '7z', 'rar', 'wasm', 'o', 'obj', 'class', 'pyc', 'pyo', 'jar', 'war',
  'mp3', 'mp4', 'avi', 'mov', 'mkv', 'flac', 'wav', 'ogg',
  'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
]);

function isBlockedPath(filePath: string): boolean {
  const resolved = path.resolve(filePath);
  if (BLOCKED_PATHS.has(resolved)) return true;
  if (resolved.startsWith('/proc/') && (resolved.endsWith('/fd/0') || resolved.endsWith('/fd/1') || resolved.endsWith('/fd/2'))) return true;
  return false;
}

function isBinaryFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase().slice(1);
  return BINARY_EXTENSIONS.has(ext) && !IMAGE_EXTENSIONS.has(ext);
}

function addLineNumbers(content: string, startLine: number): string {
  const lines = content.split('\n');
  return lines.map((line, i) => {
    const lineNum = String(startLine + i).padStart(6, ' ');
    return `${lineNum}\t${line}`;
  }).join('\n');
}

export const FileReadTool: ToolDefinition = {
  name: 'Read',
  description: 'Read a file from the local filesystem',
  prompt: `Reads a file from the local filesystem. You can access any file directly by using this tool.

Usage:
- The file_path parameter must be an absolute path, not a relative path
- By default, it reads up to ${MAX_LINES} lines starting from the beginning of the file
- You can optionally specify a line offset and limit for large files
- Results are returned using cat -n format, with line numbers starting at 1
- This tool can read images (PNG, JPG, etc) — contents are presented visually as base64
- This tool can read Jupyter notebooks (.ipynb)
- This tool can only read files, not directories. Use Bash tool with ls for directories
- You will regularly be asked to read screenshots. ALWAYS use this tool to view them`,

  inputSchema: {
    type: 'object',
    properties: {
      file_path: { type: 'string', description: 'The absolute path to the file to read' },
      offset: { type: 'number', description: 'The line number to start reading from (1-based)' },
      limit: { type: 'number', description: 'The number of lines to read' },
    },
    required: ['file_path'],
  },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(input, context): Promise<ToolResult> {
    const { file_path, offset = 1, limit } = input;
    const fullPath = path.resolve(file_path);

    try {
      // Security checks
      if (isBlockedPath(fullPath)) {
        return { success: false, error: `Cannot read '${file_path}': this device file would block or produce infinite output.` };
      }

      if (isBinaryFile(fullPath)) {
        const ext = path.extname(fullPath).toLowerCase();
        return { success: false, error: `This tool cannot read binary files (${ext}). Use Bash tool for binary analysis.` };
      }

      const fileStat = await stat(fullPath);
      if (fileStat.size > MAX_FILE_SIZE) {
        return { success: false, error: `File too large (${(fileStat.size / 1024 / 1024).toFixed(1)}MB). Max ${MAX_FILE_SIZE / 1024 / 1024}MB. Use offset/limit.` };
      }

      // Check if already read and unchanged (dedup like Claude Code)
      const existing = context.readFileState.get(fullPath);
      if (existing && existing.offset === offset && existing.limit === limit && !existing.isPartialView) {
        const currentMtime = Math.floor(fileStat.mtimeMs);
        if (currentMtime === existing.timestamp) {
          return { success: true, data: { type: 'file_unchanged', message: 'File unchanged since last read. Content from earlier Read is still current.' } };
        }
      }

      const ext = path.extname(fullPath).toLowerCase().slice(1);

      // Image handling
      if (IMAGE_EXTENSIONS.has(ext)) {
        const buffer = await readFile(fullPath);
        const base64 = buffer.toString('base64');
        const mediaType = ext === 'jpg' ? 'jpeg' : ext === 'svg' ? 'svg+xml' : ext;
        context.readFileState.set(fullPath, { content: `[image: ${base64.length} chars base64]`, timestamp: Math.floor(fileStat.mtimeMs), offset, limit });
        return { success: true, data: { type: 'image', file_path, base64, media_type: `image/${mediaType}`, size: buffer.length } };
      }

      // Notebook handling
      if (ext === 'ipynb') {
        const content = await readFile(fullPath, 'utf-8');
        context.readFileState.set(fullPath, { content, timestamp: Math.floor(fileStat.mtimeMs), offset, limit });
        try {
          const notebook = JSON.parse(content);
          const cells = (notebook.cells || []).map((cell: any, i: number) => ({
            index: i,
            type: cell.cell_type,
            source: Array.isArray(cell.source) ? cell.source.join('') : (cell.source || ''),
            outputs: cell.outputs || [],
          }));
          return { success: true, data: { type: 'notebook', file_path, cells, totalCells: cells.length } };
        } catch {
          return { success: true, data: { type: 'text', file_path, content, totalLines: content.split('\n').length, startLine: 1, numLines: content.split('\n').length } };
        }
      }

      // Text file reading
      const fileContent = await readFile(fullPath, 'utf-8');
      const allLines = fileContent.split('\n');
      const totalLines = allLines.length;

      const startIdx = Math.max(0, offset - 1);
      const endIdx = limit ? Math.min(startIdx + limit, totalLines) : totalLines;
      const sliced = allLines.slice(startIdx, endIdx);
      const content = sliced.join('\n');

      if (content.length === 0 && offset > 1) {
        return { success: true, data: { type: 'text', file_path, content: '', totalLines, startLine: offset, numLines: 0, warning: `File has ${totalLines} lines. Offset ${offset} is beyond end of file.` } };
      }

      const numberedContent = addLineNumbers(content, offset);
      const isPartial = limit !== undefined || offset > 1;

      context.readFileState.set(fullPath, {
        content: fileContent,
        timestamp: Math.floor(fileStat.mtimeMs),
        offset,
        limit,
        isPartialView: isPartial,
      });

      return {
        success: true,
        data: {
          type: 'text',
          file_path,
          content: numberedContent,
          totalLines,
          startLine: offset,
          numLines: sliced.length,
        },
      };
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        // Try to suggest similar file
        const dir = path.dirname(fullPath);
        const baseName = path.basename(fullPath);
        try {
          const files = await readdir(dir);
          const similar = files.find(f => f.toLowerCase().includes(baseName.toLowerCase().slice(0, -4)) || baseName.toLowerCase().includes(f.toLowerCase().slice(0, -4)));
          if (similar) {
            return { success: false, error: `File does not exist: ${file_path}. Did you mean ${path.join(dir, similar)}?` };
          }
        } catch {}
        return { success: false, error: `File does not exist: ${file_path}` };
      }
      if (error.code === 'EACCES') {
        return { success: false, error: `Permission denied: ${file_path}` };
      }
      return { success: false, error: `Failed to read file: ${error.message}` };
    }
  },
};
