'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { PermissionRequest } from '@/types/agent';

interface PermissionPromptProps {
  request: PermissionRequest;
  onApprove: () => void;
  onDeny: () => void;
}

const riskConfig = {
  low: { color: 'text-[#00ff88] border-[#00ff88]/20 bg-[#00ff88]/5', label: 'Low Risk', icon: Shield },
  medium: { color: 'text-[#ffaa00] border-[#ffaa00]/20 bg-[#ffaa00]/5', label: 'Medium Risk', icon: ShieldAlert },
  high: { color: 'text-[#ff4444] border-[#ff4444]/20 bg-[#ff4444]/5', label: 'High Risk', icon: ShieldAlert },
};

export function PermissionPrompt({ request, onApprove, onDeny }: PermissionPromptProps) {
  const config = riskConfig[request.riskLevel];
  const Icon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="mx-4 mb-4 rounded-xl border-2 border-dashed overflow-hidden"
        style={{
          borderColor: request.riskLevel === 'high' ? 'rgba(255,68,68,0.4)' : request.riskLevel === 'medium' ? 'rgba(255,170,0,0.4)' : 'rgba(0,255,136,0.3)',
          background: request.riskLevel === 'high' ? 'rgba(255,68,68,0.05)' : request.riskLevel === 'medium' ? 'rgba(255,170,0,0.05)' : 'rgba(0,255,136,0.03)',
        }}
      >
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${config.color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-white">Permission Required</p>
                <Badge variant="outline" className={`h-4 text-[9px] px-1.5 ${config.color}`}>
                  {config.label}
                </Badge>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-0.5">{request.toolName}</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-300 mb-4 leading-relaxed">
            {request.description}
          </p>

          {/* Input preview */}
          <div className="bg-black/30 rounded-lg p-3 mb-4 max-h-32 overflow-y-auto">
            <pre className="text-[11px] text-gray-500 font-mono whitespace-pre-wrap break-all">
              {JSON.stringify(request.input, null, 2).slice(0, 500)}
            </pre>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button
              onClick={onDeny}
              variant="outline"
              className="flex-1 h-10 text-sm border-white/10 text-gray-400 hover:bg-white/5 hover:text-gray-200"
            >
              <X className="h-4 w-4 mr-2" />
              Deny
            </Button>
            <Button
              onClick={onApprove}
              className={`flex-1 h-10 text-sm font-medium ${
                request.riskLevel === 'high'
                  ? 'bg-[#ff4444]/20 text-[#ff4444] border border-[#ff4444]/30 hover:bg-[#ff4444]/30'
                  : request.riskLevel === 'medium'
                    ? 'bg-[#ffaa00]/20 text-[#ffaa00] border border-[#ffaa00]/30 hover:bg-[#ffaa00]/30'
                    : 'bg-[#00ff88]/20 text-[#00ff88] border border-[#00ff88]/30 hover:bg-[#00ff88]/30'
              }`}
            >
              <ShieldCheck className="h-4 w-4 mr-2" />
              Allow
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
