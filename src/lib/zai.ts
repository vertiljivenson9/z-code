// ============================================================
// Z.AI BRAIN CLIENT — Works everywhere (local + production)
// Falls back to .z-ai-config if available, else uses env vars
// ============================================================

import ZAI from 'z-ai-web-dev-sdk';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

interface ZAIConfig {
  baseUrl: string;
  apiKey: string;
  chatId?: string;
  userId?: string;
  token?: string;
}

function loadConfigFromFile(): ZAIConfig | null {
  const paths = [
    path.join(process.cwd(), '.z-ai-config'),
    path.join(os.homedir(), '.z-ai-config'),
    '/etc/.z-ai-config',
  ];
  for (const p of paths) {
    try {
      if (fs.existsSync(p)) {
        const data = fs.readFileSync(p, 'utf-8');
        return JSON.parse(data);
      }
    } catch {}
  }
  return null;
}

function loadConfigFromEnv(): ZAIConfig {
  // Support OpenAI-compatible endpoints or Z.ai gateway
  const baseUrl = process.env.ZAI_BASE_URL || process.env.OPENAI_BASE_URL || '';
  const apiKey = process.env.ZAI_API_KEY || process.env.OPENAI_API_KEY || '';
  
  if (baseUrl && apiKey) {
    return { baseUrl, apiKey };
  }

  // Fallback: return empty (SDK will use .z-ai-config)
  return { baseUrl: '', apiKey: '' };
}

// Singleton ZAI instance
let _zai: any = null;

export async function getZAI(): Promise<any> {
  if (_zai) return _zai;
  
  // Try file config first (local dev environment)
  const fileConfig = loadConfigFromFile();
  if (fileConfig && fileConfig.baseUrl) {
    _zai = await ZAI.create();
    return _zai;
  }

  // Try env vars (production deployment)
  const envConfig = loadConfigFromEnv();
  if (envConfig.baseUrl && envConfig.apiKey) {
    // Write a temporary config so SDK can use it
    const tmpConfig = path.join(os.tmpdir(), '.z-ai-config');
    fs.writeFileSync(tmpConfig, JSON.stringify(envConfig));
    
    // Override config paths by setting cwd temporarily
    const originalCwd = process.cwd();
    try {
      process.chdir(os.tmpdir());
      _zai = await ZAI.create();
    } finally {
      process.chdir(originalCwd);
    }
    
    if (_zai) {
      return _zai;
    }
  }

  // Last resort: try SDK default
  try {
    _zai = await ZAI.create();
    return _zai;
  } catch (err: any) {
    throw new Error(
      `Z.AI SDK initialization failed. Please configure:\n` +
      `  Option 1: Create .z-ai-config in project root with: {"baseUrl":"...","apiKey":"..."}\n` +
      `  Option 2: Set env vars: ZAI_BASE_URL + ZAI_API_KEY\n` +
      `  Original error: ${err.message}`
    );
  }
}

// Direct fetch-based LLM call (bypasses SDK for production)
export async function callLLM(params: {
  messages: any[];
  tools?: any[];
  tool_choice?: string;
  stream?: boolean;
}): Promise<any> {
  const fileConfig = loadConfigFromFile();
  const envConfig = loadConfigFromEnv();
  const config = (fileConfig?.baseUrl ? fileConfig : envConfig) as ZAIConfig;

  if (!config.baseUrl) {
    throw new Error('No LLM endpoint configured. Set ZAI_BASE_URL and ZAI_API_KEY.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (config.apiKey) headers['Authorization'] = `Bearer ${config.apiKey}`;
  if (config.token) headers['X-Token'] = config.token;

  const body: any = { messages };
  if (params.tools) body.tools = params.tools;
  if (params.tool_choice) body.tool_choice = params.tool_choice;
  if (params.stream) body.stream = true;

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LLM API error ${response.status}: ${text.slice(0, 500)}`);
  }

  if (params.stream) {
    return response;
  }

  return response.json();
}

export { loadConfigFromFile, loadConfigFromEnv };
