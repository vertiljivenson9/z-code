'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Users,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Loader2,
  Zap,
} from 'lucide-react';
import type { Worker, WorkerStatus } from '@/types/agent';

interface WorkerPanelProps {
  workers: Worker[];
  isOpen: boolean;
  onToggle: () => void;
  onSendMessageToWorker?: (workerId: string) => void;
}

const workerStatusConfig: Record<WorkerStatus, {
  icon: React.ReactNode;
  label: string;
  color: string;
  badgeClass: string;
}> = {
  queued: {
    icon: <Clock className="h-3.5 w-3.5 text-gray-500" />,
    label: 'Queued',
    color: 'text-gray-500',
    badgeClass: 'border-gray-500/20 text-gray-500',
  },
  running: {
    icon: <Loader2 className="h-3.5 w-3.5 text-[#4488ff] animate-spin" />,
    label: 'Running',
    color: 'text-[#4488ff]',
    badgeClass: 'border-[#4488ff]/20 text-[#4488ff]',
  },
  completed: {
    icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#00ff88]" />,
    label: 'Completed',
    color: 'text-[#00ff88]',
    badgeClass: 'border-[#00ff88]/20 text-[#00ff88]',
  },
  failed: {
    icon: <XCircle className="h-3.5 w-3.5 text-[#ff4444]" />,
    label: 'Failed',
    color: 'text-[#ff4444]',
    badgeClass: 'border-[#ff4444]/20 text-[#ff4444]',
  },
};

export function WorkerPanel({ workers, isOpen, onToggle, onSendMessageToWorker }: WorkerPanelProps) {
  const runningCount = workers.filter((w) => w.status === 'running').length;
  const completedCount = workers.filter((w) => w.status === 'completed').length;
  const failedCount = workers.filter((w) => w.status === 'failed').length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
          className="mx-4 mb-4 rounded-xl border border-[#ff8800]/20 bg-[#0d0d0d]/95 backdrop-blur-xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#ff8800]/10 border border-[#ff8800]/20 flex items-center justify-center">
                <Zap className="h-4 w-4 text-[#ff8800]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Coordinator Mode</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-gray-500">
                    {runningCount} running · {completedCount} completed · {failedCount} failed
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="h-5 text-[9px] px-2 border-[#ff8800]/20 text-[#ff8800]">
                {workers.length} workers
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="h-6 w-6 p-0 text-gray-500 hover:text-white"
              >
                <Users className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Workers list */}
          <ScrollArea className="max-h-72">
            <div className="p-3 space-y-2">
              {workers.map((worker) => {
                const config = workerStatusConfig[worker.status];
                const duration = worker.startedAt && worker.completedAt
                  ? ((worker.completedAt - worker.startedAt) / 1000).toFixed(1) + 's'
                  : worker.startedAt
                    ? `${((Date.now() - worker.startedAt) / 1000).toFixed(0)}s`
                    : null;

                return (
                  <motion.div
                    key={worker.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="rounded-lg border border-white/5 bg-white/[0.02] p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">{config.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-gray-200">{worker.name}</span>
                          <Badge variant="outline" className={`h-4 text-[9px] px-1.5 ${config.badgeClass}`}>
                            {config.label}
                          </Badge>
                          {duration && (
                            <span className="text-[10px] text-gray-600">{duration}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 leading-relaxed">{worker.task}</p>

                        {/* Result summary */}
                        {worker.status === 'completed' && worker.result && (
                          <div className="mt-2 p-2 bg-[#00ff88]/5 rounded border border-[#00ff88]/10">
                            <p className="text-[10px] text-[#00ff88]/70 leading-relaxed">
                              {worker.result.slice(0, 200)}
                              {worker.result.length > 200 && '...'}
                            </p>
                          </div>
                        )}

                        {/* Error display */}
                        {worker.status === 'failed' && worker.error && (
                          <div className="mt-2 p-2 bg-[#ff4444]/5 rounded border border-[#ff4444]/10">
                            <p className="text-[10px] text-[#ff8888] leading-relaxed">
                              {worker.error.slice(0, 200)}
                            </p>
                          </div>
                        )}

                        {/* Message to worker */}
                        {worker.status === 'running' && onSendMessageToWorker && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onSendMessageToWorker(worker.id)}
                            className="mt-2 h-7 gap-1.5 px-2 text-[10px] text-[#4488ff] hover:bg-[#4488ff]/5"
                          >
                            <Send className="h-3 w-3" />
                            Send message
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {workers.length === 0 && (
                <div className="flex flex-col items-center py-8 text-gray-600">
                  <Users className="h-8 w-8 mb-2 opacity-30" />
                  <p className="text-xs">No workers yet</p>
                  <p className="text-[10px] mt-0.5">Workers will appear here</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
