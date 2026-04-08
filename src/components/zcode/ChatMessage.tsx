'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Bot, User } from 'lucide-react';
import type { ChatMessage as ChatMessageType } from '@/types/agent';
import { ToolCallBlock } from './ToolCallBlock';

// Code block component with syntax highlighting
function CodeBlock({ language, children }: { language: string; children: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper group my-2">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/5">
        <span className="text-xs font-mono text-gray-500 uppercase">{language || 'code'}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-6 px-2 text-gray-500 hover:text-white hover:bg-white/5"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#00ff88]" /> : <Copy className="h-3.5 w-3.5" />}
          <span className="text-[10px] ml-1">{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        customStyle={{
          background: '#0d1117',
          margin: 0,
          padding: '16px',
          fontSize: '13px',
          lineHeight: '1.6',
          borderRadius: '0 0 8px 8px',
        }}
        showLineNumbers={false}
        wrapLongLines={true}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
}

// Markdown renderer with GFM support
function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            // Check if it's a code block (has language class or contains newlines)
            if (match || codeString.includes('\n')) {
              return <CodeBlock language={match ? match[1] : ''}>{codeString}</CodeBlock>;
            }
            return <code className={className} {...props}>{children}</code>;
          },
          // Style links
          a({ href, children, ...props }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#00ff88] hover:text-[#00ff88]/80 underline decoration-[#00ff88]/30 hover:decoration-[#00ff88] transition-colors" {...props}>
                {children}
              </a>
            );
          },
          // Style tables
          table({ children, ...props }) {
            return (
              <div className="overflow-x-auto my-3">
                <table className="w-full border-collapse text-sm" {...props}>{children}</table>
              </div>
            );
          },
          th({ children, ...props }) {
            return (
              <th className="px-3 py-2 bg-white/5 border border-white/8 text-left font-semibold text-white text-xs" {...props}>
                {children}
              </th>
            );
          },
          td({ children, ...props }) {
            return (
              <td className="px-3 py-2 border border-white/8 text-gray-400 text-xs" {...props}>
                {children}
              </td>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// Chat message bubble
export function ChatMessage({ message }: { message: ChatMessageType }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex gap-3 px-4 py-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback
          className={
            isUser
              ? 'bg-[#1a1a2e] text-[#7c6cff] text-xs font-semibold border border-[#7c6cff]/20'
              : 'bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20'
          }
        >
          {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
        </AvatarFallback>
      </Avatar>

      <div className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Tool calls shown before assistant text */}
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="mb-2 w-full max-w-full space-y-1">
            {message.toolCalls.map((tc) => (
              <ToolCallBlock key={tc.id} toolCall={tc} />
            ))}
          </div>
        )}

        {/* Message content */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-[#1a1a2e] text-gray-200 border border-[#7c6cff]/10 rounded-tr-sm'
              : 'bg-[#111118] text-gray-300 border border-white/5 rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>

        {/* Timestamp */}
        <span className="text-[10px] text-gray-600 mt-1 px-1">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}

// Streaming text indicator
export function StreamingMessage({ content }: { content: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3 px-4 py-3"
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20 animate-pulse">
          <Bot className="h-3.5 w-3.5" />
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col max-w-[85%] sm:max-w-[75%] items-start">
        <div className="rounded-2xl px-4 py-3 text-sm leading-relaxed bg-[#111118] text-gray-300 border border-white/5 rounded-tl-sm">
          <div className="flex items-center gap-2">
            <MarkdownRenderer content={content} />
            <span className="inline-block w-0.5 h-4 bg-[#00ff88] animate-pulse" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
