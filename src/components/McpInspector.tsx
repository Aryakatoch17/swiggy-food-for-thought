'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Lock, PlugZap, Terminal, Trash2, Unlock } from 'lucide-react';
import type { McpAuthStatus, McpMode, McpToolLog } from '@/lib/types';

interface McpInspectorProps {
  logs: McpToolLog[];
  mcpMode: McpMode;
  authStatus: McpAuthStatus | null;
  safeDemoLock: boolean;
  onToggleMode: (mode: McpMode) => void;
  onToggleSafeLock: () => void;
  onClear: () => void;
  onCollapse: () => void;
}

export function McpInspector({
  logs,
  mcpMode,
  authStatus,
  safeDemoLock,
  onToggleMode,
  onToggleSafeLock,
  onClear,
  onCollapse,
}: McpInspectorProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const isLive = Boolean(authStatus?.connected && mcpMode === 'live');

  return (
    <aside className="flex flex-col h-full bg-[#12100E] text-white border-l-2 border-[#FF3B00]">
      <div className="px-4 py-3 border-b border-white/10 bg-[#0B0908] flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#FF3B00] flex items-center justify-center shrink-0">
            <Terminal className="w-4 h-4 text-white" />
          </div>
          <div className="font-display text-base tracking-wider truncate">MCP Inspector</div>
        </div>
        <button
          type="button"
          onClick={onCollapse}
          className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
          title="Collapse"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
            <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-[#FF6319]'}`} />
            {isLive ? 'Live OAuth 2.1' : 'Simulated Replay'}
          </span>
          <a
            href="/api/mcp/auth/start"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF3B00] hover:bg-[#D92900] text-white text-[10.5px] font-bold"
          >
            <PlugZap className="w-3 h-3" />
            OAuth
          </a>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white/5">
          {(['simulated', 'live'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onToggleMode(m)}
              className={`py-1 rounded-md text-[10.5px] font-bold uppercase tracking-wide transition ${
                mcpMode === m ? 'bg-[#FF3B00] text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {m === 'simulated' ? 'Replay' : 'Live MCP'}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-[10.5px]">
          <button
            type="button"
            onClick={onToggleSafeLock}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-white/80 hover:text-white"
          >
            {safeDemoLock ? <Lock className="w-3 h-3 text-emerald-400" /> : <Unlock className="w-3 h-3 text-rose-400" />}
            Safe Lock {safeDemoLock ? 'ON' : 'OFF'}
          </button>
          <button type="button" onClick={onClear} className="p-1 text-white/50 hover:text-rose-400" title="Clear logs">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {logs.map((log, i) => {
          const isOpen = openId === log.id || (openId === null && i === 0);
          return (
            <div key={log.id} className="rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : log.id)}
                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/5"
              >
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold truncate">
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-white/50" /> : <ChevronRight className="w-3.5 h-3.5 text-white/50" />}
                  {log.tool}
                </span>
                <span className="font-mono text-[10px] shrink-0 text-emerald-400">
                  {log.status} · {log.latencyMs}ms
                </span>
              </button>
              {isOpen && (
                <pre className="px-3 py-2 bg-[#090807] border-t border-white/10 text-[10px] font-mono text-amber-200 overflow-x-auto max-h-48">
                  {JSON.stringify(log.response, null, 2)}
                </pre>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
