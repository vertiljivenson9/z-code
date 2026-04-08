'use client';

import { motion } from 'framer-motion';
import { Bot } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface ThinkingIndicatorProps {
  status: 'thinking' | 'running';
}

const thinkingTexts = [
  'Analyzing request...',
  'Planning approach...',
  'Considering options...',
  'Building strategy...',
  'Mapping dependencies...',
];

const runningTexts = [
  'Executing tools...',
  'Processing results...',
  'Building response...',
  'Compiling findings...',
];

export function ThinkingIndicator({ status }: ThinkingIndicatorProps) {
  const texts = status === 'thinking' ? thinkingTexts : runningTexts;
  const [text] = texts;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex gap-3 px-4 py-2"
    >
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className="bg-[#00ff88]/10 text-[#00ff88] text-xs font-semibold border border-[#00ff88]/20 animate-pulse">
          <Bot className="h-3.5 w-3.5" />
        </AvatarFallback>
      </Avatar>
      <div className="bg-[#111118] border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3 min-w-[200px]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {/* Animated dots */}
            <motion.span
              className="w-1.5 h-1.5 bg-[#00ff88] rounded-full"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
            />
            <motion.span
              className="w-1.5 h-1.5 bg-[#00ff88] rounded-full"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
            />
            <motion.span
              className="w-1.5 h-1.5 bg-[#00ff88] rounded-full"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
            />
          </div>
          <span className="text-xs text-gray-500">{text}</span>
        </div>
      </div>
    </motion.div>
  );
}
