'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Lock,
  PlugZap,
  RefreshCw,
  Terminal,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { McpAuthStatus, McpMode, McpToolLog } from '@/lib/types';

interface McpInspectorProps {
  logs: McpToolLog[];
  mcpMode: McpMode;
  authStatus: McpAuthStatus | null;
  safeDemoMode: boolean;
  isMobileSheet?: boolean;
  onToggleMode: (mode: McpMode) => void;
  onToggleSafeDemoMode: () => void;
  onDiscoverTools: () => void;
  onClear: () => void;
  onClose: () => void;
}

export function McpInspector({
  logs,
  mcpMode,
  authStatus,
  safeDemoMode,
  isMobileSheet = false,
  onToggleMode,
  onToggleSafeDemoMode,
  onDiscoverTools,
  onClear,
  onClose,
}: McpInspectorProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const effectiveLive = Boolean(
    authStatus?.connected && !authStatus?.mockEnvFlag && mcpMode === 'live'
  );

  return (
    <aside
      className={`flex flex-col bg-[#12100E] text-white ${
        isMobileSheet
          ? 'h-[72vh] rounded-t-3xl border-t-2 border-[#FF5200] shadow-2xl'
          : 'h-full border-l-2 border-[#FF5200]'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/10 bg-[#0B0908] flex items-center justify-between gap-2 shrink-0 rounded-t-3xl lg:rounded-none">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#FF5200] flex items-center justify-center shrink-0">
            <Terminal className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black tracking-wide truncate">MCP Inspector</div>
            <div className="text-[9.5px] text-white/55 truncate">
              Server: /food · {logs.length} call{logs.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
          aria-label="Close MCP Inspector"
        >
          {isMobileSheet ? <X className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Controls */}
      <div className="px-4 py-2.5 border-b border-white/10 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                effectiveLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            {effectiveLive ? 'LIVE OAuth 2.1' : 'SIMULATED (mock)'}
          </span>
          <a
            href="/api/mcp/auth/start"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FF5200] hover:bg-[#E04800] text-white text-[10px] font-bold"
          >
            <PlugZap className="w-3 h-3" />
            Connect OAuth
          </a>
        </div>

        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/5">
          {(['simulated', 'live'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onToggleMode(m)}
              className={`py-1 rounded-md text-[10px] font-bold uppercase tracking-wide transition ${
                mcpMode === m ? 'bg-[#FF5200] text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {m === 'simulated' ? 'Mock Mode' : 'Live /food'}
            </button>
          ))}
        </div>

        {authStatus?.mockEnvFlag && mcpMode === 'live' && (
          <div className="text-[9.5px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2 py-1">
            USE_MOCK_MCP=true is set on server — calls stay honestly badged SIMULATED.
          </div>
        )}

        <div className="flex items-center justify-between gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={onToggleSafeDemoMode}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-white/85 hover:text-white"
          >
            {safeDemoMode ? (
              <Lock className="w-3 h-3 text-emerald-400" />
            ) : (
              <Unlock className="w-3 h-3 text-rose-400" />
            )}
            Safe {safeDemoMode ? 'ON' : 'OFF'}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onDiscoverTools}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-white/80 hover:text-white"
              title="Run MCP tools/list"
            >
              <RefreshCw className="w-3 h-3" />
              tools/list
            </button>
            <button
              type="button"
              onClick={onClear}
              className="p-1 text-white/50 hover:text-rose-400"
              aria-label="Clear logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Log Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {logs.length === 0 && (
          <div className="text-center text-[11px] text-white/45 py-8">
            No MCP calls yet. Interact with Wave Hub or LoopBot to stream logs.
          </div>
        )}

        {logs.map((log, i) => {
          const isOpen = openId === log.id || (openId === null && i === 0);
          return (
            <div
              key={log.id}
              className="rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : log.id)}
                className="w-full px-3 py-2 text-left hover:bg-white/5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold truncate">
                    {isOpen ? (
                      <ChevronDown className="w-3 h-3 text-white/50 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-white/50 shrink-0" />
                    )}
                    <span className="text-[#FF7A3D]">{log.server}</span>
                    <span className="truncate">{log.tool}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-black shrink-0 ${
                      log.mode === 'live'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {log.mode === 'live' ? 'LIVE' : 'SIMULATED'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[9.5px] font-mono text-white/55 pl-4">
                  <span>
                    HTTP {log.status} · {log.latencyMs}ms
                  </span>
                  <span>{log.source}</span>
                </div>
              </button>

              {isOpen && (
                <div className="px-3 py-2 bg-[#090807] border-t border-white/10 space-y-1.5 text-[9.5px] font-mono">
                  {log.note && (
                    <div className="text-amber-300 leading-snug">{log.note}</div>
                  )}
                  {log.error && (
                    <div className="text-rose-400 leading-snug">Error: {log.error}</div>
                  )}
                  <div>
                    <div className="text-white/45 mb-0.5">args</div>
                    <pre className="text-sky-200 overflow-x-auto whitespace-pre-wrap break-all">
                      {JSON.stringify(log.args ?? {}, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-white/45 mb-0.5">response (truncated)</div>
                    <pre className="text-amber-200 overflow-x-auto whitespace-pre-wrap break-all max-h-40">
                      {log.truncatedResponse || JSON.stringify(log.response, null, 2).slice(0, 480)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
