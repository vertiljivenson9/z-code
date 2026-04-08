// ============================================================
// BASH TOOL — Claude Code BashTool pattern
// Executes shell commands with timeout, cwd, security checks
// ============================================================

import { exec } from 'child_process';
import * as path from 'path';
import { promisify } from 'util';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

const execAsync = promisify(exec);

const DANGEROUS_PATTERNS = [
  /\brm\s+(-[rfRF]+\s+)?\/\b/,      // rm -rf /
  /\brm\s+(-[rfRF]+\s+)?\*/b/,       // rm -rf *
  /\bmkfs\b/,                         // format filesystem
  /\bdd\s+if=.*of=\/dev\//,          // dd to device
  />\s*\/dev\/sd[a-z]/,               // write to disk
  /\bchmod\s+(-R\s+)?777\b/,         // chmod 777
  /\b:()\s*\{.*\}\s*;/,              // fork bomb
  /\bcurl.*\|\s*(ba)?sh\b/,          // curl | sh
  /\bwget.*\|\s*(ba)?sh\b/,          // wget | sh
];

export const BashTool: ToolDefinition = {
  name: 'Bash',
  description: 'Execute shell commands',
  prompt: `Execute a shell (bash) command. The command runs in the current working directory.

IMPORTANT:
- Command timeout defaults to 120s, max 600s
- stdout and stderr are captured and returned
- The exit code is returned for error handling
- Use this for: running tests, building projects, installing packages, git operations
- For file operations, prefer the dedicated Read/Write/Edit tools
- Working directory is the project root`,

  inputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'The shell command to execute' },
      timeout: { type: 'number', description: 'Timeout in milliseconds (default: 120000, max: 600000)' },
    },
    required: ['command'],
  },

  isConcurrencySafe: () => false,

  async execute(input, context): Promise<ToolResult> {
    const { command, timeout: inputTimeout } = input;
    const timeout = Math.min(Math.max(inputTimeout || 120000, 1000), 600000);

    try {
      // Check for dangerous patterns
      for (const pattern of DANGEROUS_PATTERNS) {
        if (pattern.test(command)) {
          return { success: false, error: `DANGEROUS command detected. Pattern: ${pattern.source}. This command could cause irreversible damage. If you're sure, ask the user for confirmation.` };
        }
      }

      const cwd = context.cwd || '/home/z/my-project';

      const { stdout, stderr } = await execAsync(command, {
        cwd,
        timeout,
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        env: { ...process.env },
      });

      // Add line numbers to output like Claude Code
      const addLineNumbers = (text: string) => {
        if (!text.trim()) return '';
        return text.split('\n').map((line, i) => {
          const num = String(i + 1).padStart(4, ' ');
          return `${num}  ${line}`;
        }).join('\n');
      };

      return {
        success: true,
        data: {
          type: 'bash_result',
          command,
          stdout: addLineNumbers(stdout),
          stderr: addLineNumbers(stderr),
          exitCode: 0,
          cwd,
        },
      };
    } catch (error: any) {
      const stdout = error.stdout ? error.stdout.split('\n').map((l: string, i: number) => `${String(i+1).padStart(4,' ')}  ${l}`).join('\n') : '';
      const stderr = error.stderr ? error.stderr.split('\n').map((l: string, i: number) => `${String(i+1).padStart(4,' ')}  ${l}`).join('\n') : '';

      return {
        success: error.code === 0 || !error.code,
        data: {
          type: 'bash_result',
          command,
          stdout,
          stderr,
          exitCode: error.code || 1,
          error: error.killed ? 'Command timed out' : (error.message || 'Command failed'),
        },
      };
    }
  },
};
