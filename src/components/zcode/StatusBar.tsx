'use client';

import { type AgentStatus, type AgentMode, type SessionStats } from '@/types/agent';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Code2,
  Settings,
  Circle,
  Zap,
  Trash2,
  Token,
  Wrench,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface StatusBarProps {
  status: AgentStatus;
  mode: AgentMode;
  stats: SessionStats;
  hasMessages: boolean;
  onModeChange: (mode: AgentMode) => void;
  onClear: () => void;
  isCoordinator: boolean;
}

const statusConfig: Record<AgentStatus, { label: string; color: string; dotColor: string }> = {
  idle: { label: 'Ready', color: 'text-[#00ff88]', dotColor: 'bg-[#00ff88]' },
  thinking: { label: 'Thinking...', color: 'text-[#ffaa00]', dotColor: 'bg-[#ffaa00] animate-pulse' },
  running: { label: 'Running', color: 'text-[#4488ff]', dotColor: 'bg-[#4488ff] animate-pulse' },
  error: { label: 'Error', color: 'text-[#ff4444]', dotColor: 'bg-[#ff4444]' },
};

export function StatusBar({
  status,
  mode,
  stats,
  hasMessages,
  onModeChange,
  onClear,
  isCoordinator,
}: StatusBarProps) {
  const config = statusConfig[status];

  return (
    <header className="relative z-10 flex items-center justify-between px-3 py-2.5 border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-xl safe-top">
      {/* Left: Logo + Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/20 flex items-center justify-center shrink-0">
          <Code2 className="h-4 w-4 text-[#00ff88]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-white leading-none">
              Z-<span className="text-[#00ff88]">Code</span>
            </h1>
            {isCoordinator && (
              <Badge className="h-4 text-[8px] px-1.5 bg-[#ff8800]/10 text-[#ff8800] border-[#ff8800]/20 hover:bg-[#ff8800]/15">
                COORD
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <motion.div
              animate={{ scale: status === 'thinking' || status === 'running' ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 1.5, repeat: status === 'thinking' || status === 'running' ? Infinity : 0 }}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor} inline-block`} />
            </motion.div>
            <span className={`text-[10px] ${config.color}`}>{config.label}</span>
          </div>
        </div>
      </div>

      {/* Center: Stats */}
      <div className="hidden sm:flex items-center gap-3">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                <Token className="h-3 w-3" />
                <span>{stats.tokenCount > 0 ? `${(stats.tokenCount / 1000).toFixed(1)}k` : '—'} tokens</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom"><p className="text-xs">Token usage</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                <Wrench className="h-3 w-3" />
                <span>{stats.toolUses} tools</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom"><p className="text-xs">Tool invocations</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                <Circle className="h-2.5 w-2.5" />
                <span>{stats.messageCount} msgs</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom"><p className="text-xs">Messages in session</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-1">
        {/* Mode Toggle */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onModeChange(mode === 'normal' ? 'coordinator' : 'normal')}
                className={`h-8 gap-1.5 px-2 text-[10px] transition-all ${
                  isCoordinator
                    ? 'text-[#ff8800] bg-[#ff8800]/5 hover:bg-[#ff8800]/10'
                    : 'text-gray-600 hover:text-gray-400 hover:bg-white/5'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isCoordinator ? 'Coordinator' : 'Normal'}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p className="text-xs">{isCoordinator ? 'Switch to Normal mode' : 'Switch to Coordinator mode'}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Clear */}
        {hasMessages && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClear}
                  className="h-8 w-8 p-0 text-gray-500 hover:text-red-400 hover:bg-red-400/5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom"><p className="text-xs">Clear chat</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {/* Settings */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-gray-500 hover:text-gray-300 hover:bg-white/5"
              >
                <Settings className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom"><p className="text-xs">Settings</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </header>
  );
}
