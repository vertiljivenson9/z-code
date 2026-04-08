// ============================================================
// WEB SEARCH + WEB FETCH TOOLS
// Using z-ai-web-dev-sdk (backend only)
// ============================================================

import ZAI from 'z-ai-web-dev-sdk';
import type { ToolDefinition, ToolUseContext, ToolResult } from './types';

export const WebSearchTool: ToolDefinition = {
  name: 'web_search',
  description: 'Search the web for current information',
  prompt: `Search the web for real-time information, news, documentation, or any current data.

Returns structured results with title, URL, snippet, and date.
Use num_results to control how many results to return (default: 8, max: 15).`,

  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'The search query' },
      num_results: { type: 'number', description: 'Number of results (default: 8, max: 15)' },
    },
    required: ['query'],
  },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(input): Promise<ToolResult> {
    try {
      const zai = await ZAI.create();
      const result = await zai.functions.invoke('web_search', {
        query: input.query,
        num: Math.min(input.num_results || 8, 15),
      });
      if (!Array.isArray(result) || result.length === 0) {
        return { success: true, data: { type: 'web_search', query: input.query, results: [], count: 0 } };
      }
      const results = result.map((item: any, i: number) => ({
        position: i + 1,
        title: item.name,
        url: item.url,
        snippet: item.snippet,
        date: item.date,
        host: item.host_name,
      }));
      return { success: true, data: { type: 'web_search', query: input.query, results, count: results.length } };
    } catch (error: any) {
      return { success: false, error: `Web search failed: ${error.message}` };
    }
  },
};

export const WebFetchTool: ToolDefinition = {
  name: 'web_fetch',
  description: 'Fetch and read web page content',
  prompt: `Fetch and extract content from a web page. Returns the page title, content, and publication time.

Use this to read articles, documentation, API docs, or any web content in detail.`,

  inputSchema: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'The URL to fetch' },
    },
    required: ['url'],
  },

  isReadOnly: true,
  isConcurrencySafe: () => true,

  async execute(input): Promise<ToolResult> {
    try {
      const zai = await ZAI.create();
      const result = await zai.functions.invoke('web_fetch', { url: input.url });
      return {
        success: true,
        data: {
          type: 'web_fetch',
          url: input.url,
          title: result?.title || 'Untitled',
          content: result?.content || result?.markdown || '',
          html: result?.html?.slice(0, 5000),
          publishTime: result?.publish_time,
        },
      };
    } catch (error: any) {
      return { success: false, error: `Web fetch failed: ${error.message}` };
    }
  },
};
