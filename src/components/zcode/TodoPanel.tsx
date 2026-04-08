'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ListTodo,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import type { TodoItem, TodoStatus } from '@/types/agent';

interface TodoPanelProps {
  todos: TodoItem[];
  isOpen: boolean;
  onToggle: () => void;
  activeFilter: string | null;
  onFilter: (id: string | null) => void;
}

const statusConfig: Record<TodoStatus, { icon: React.ReactNode; color: string; bgColor: string }> = {
  pending: {
    icon: <Circle className="h-3 w-3 text-gray-500" />,
    color: 'text-gray-500',
    bgColor: 'bg-gray-500/10 border-gray-500/20',
  },
  in_progress: {
    icon: <Clock className="h-3 w-3 text-[#ffaa00] animate-pulse" />,
    color: 'text-[#ffaa00]',
    bgColor: 'bg-[#ffaa00]/10 border-[#ffaa00]/20',
  },
  completed: {
    icon: <CheckCircle2 className="h-3 w-3 text-[#00ff88]" />,
    color: 'text-[#00ff88]',
    bgColor: 'bg-[#00ff88]/10 border-[#00ff88]/20',
  },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  high: { label: 'HIGH', color: 'text-[#ff4444] border-[#ff4444]/20' },
  medium: { label: 'MED', color: 'text-[#ffaa00] border-[#ffaa00]/20' },
  low: { label: 'LOW', color: 'text-gray-500 border-gray-500/20' },
};

export function TodoPanel({ todos, isOpen, onToggle, activeFilter, onFilter }: TodoPanelProps) {
  const completedCount = todos.filter((t) => t.status === 'completed').length;
  const inProgressCount = todos.filter((t) => t.status === 'in_progress').length;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 300, opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="absolute right-0 top-0 bottom-0 w-72 bg-[#0d0d0d]/95 backdrop-blur-xl border-l border-white/5 z-20 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-[#00ff88]" />
            <span className="text-xs font-semibold text-white">Todos</span>
            <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-white/10 text-gray-500">
              {todos.length}
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            {activeFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onFilter(null)}
                className="h-6 px-1.5 text-gray-500 hover:text-white"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="h-6 w-6 p-0 text-gray-500 hover:text-white"
            >
              <ChevronUp className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 px-3 py-2 border-b border-white/5">
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ffaa00]" />
            <span className="text-gray-500">{inProgressCount} active</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88]" />
            <span className="text-gray-500">{completedCount}/{todos.length} done</span>
          </div>
        </div>

        {/* Progress bar */}
        {todos.length > 0 && (
          <div className="px-3 py-2 border-b border-white/5">
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#00ff88] rounded-full"
                animate={{ width: `${(completedCount / todos.length) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}

        {/* Todo list */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {todos.map((todo) => {
              const config = statusConfig[todo.status];
              const isActive = activeFilter === todo.id;
              const priority = priorityConfig[todo.priority || 'medium'];

              return (
                <motion.button
                  key={todo.id}
                  onClick={() => onFilter(isActive ? null : todo.id)}
                  className={`w-full text-left rounded-lg p-2.5 transition-all ${
                    isActive
                      ? 'bg-white/5 border border-[#00ff88]/20'
                      : 'hover:bg-white/[0.03] border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 shrink-0">{config.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-relaxed ${
                        todo.status === 'completed' ? 'text-gray-500 line-through' : 'text-gray-300'
                      }`}>
                        {todo.content}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge
                          variant="outline"
                          className={`h-3.5 text-[8px] px-1 ${priority.color}`}
                        >
                          {priority.label}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </motion.button>
              );
            })}
            {todos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-gray-600">
                <ListTodo className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-xs">No todos yet</p>
                <p className="text-[10px] mt-0.5">Tasks will appear here</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </motion.div>
    </AnimatePresence>
  );
}

// Collapsed toggle button for Todo Panel
export function TodoPanelToggle({
  todos,
  isOpen,
  onClick,
}: {
  todos: TodoItem[];
  isOpen: boolean;
  onClick: () => void;
}) {
  const inProgressCount = todos.filter((t) => t.status === 'in_progress').length;
  const completedCount = todos.filter((t) => t.status === 'completed').length;

  if (todos.length === 0) return null;

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={`h-8 gap-1.5 px-2 text-[10px] transition-all ${
        isOpen
          ? 'text-[#00ff88] bg-[#00ff88]/5'
          : 'text-gray-500 hover:text-gray-400 hover:bg-white/5'
      }`}
    >
      <ListTodo className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Todos</span>
      {inProgressCount > 0 && (
        <Badge className="h-4 text-[8px] px-1 bg-[#ffaa00]/20 text-[#ffaa00] border-[#ffaa00]/20">
          {inProgressCount}
        </Badge>
      )}
      {completedCount === todos.length && todos.length > 0 && (
        <CheckCircle2 className="h-3 w-3 text-[#00ff88]" />
      )}
    </Button>
  );
}
