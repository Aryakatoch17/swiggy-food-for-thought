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
      className={`flex flex-col bg-[#141210] text-[#F5F2EE] ${
        isMobileSheet
          ? 'h-[72vh] rounded-t-3xl border-t border-white/10 shadow-2xl'
          : 'h-full border-l border-white/[0.08]'
      }`}
    >
      {/* Clean Linear/Stripe-style Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.08] bg-[#0F0D0B] flex items-center justify-between gap-2 shrink-0 rounded-t-3xl lg:rounded-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
            <Terminal className="w-3.5 h-3.5 text-[#FC8019]" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[12.5px] font-semibold tracking-tight text-white truncate">
              MCP Inspector
            </div>
            <div className="text-[10.5px] font-mono text-white/45 truncate mt-0.5">
              /food · {logs.length} call{logs.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/[0.07] transition"
          aria-label="Close MCP Inspector"
        >
          {isMobileSheet ? <X className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Controls */}
      <div className="px-4 py-3 border-b border-white/[0.08] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/80">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                effectiveLive ? 'bg-[#4ADE80]' : 'bg-[#FBBF24]'
              }`}
            />
            {effectiveLive ? 'LIVE OAuth 2.1' : 'SIMULATED (mock)'}
          </span>
          <a
            href="/api/mcp/auth/start"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-[10.5px] font-medium transition"
          >
            <PlugZap className="w-3 h-3 text-[#FC8019]" strokeWidth={1.75} />
            Connect OAuth
          </a>
        </div>

        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/[0.05] border border-white/[0.06]">
          {(['simulated', 'live'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onToggleMode(m)}
              className={`py-1.5 rounded-md text-[10.5px] font-medium transition ${
                mcpMode === m
                  ? 'bg-white/[0.12] text-white shadow-sm'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              {m === 'simulated' ? 'Mock Mode' : 'Live /food'}
            </button>
          ))}
        </div>

        {authStatus?.mockEnvFlag && mcpMode === 'live' && (
          <div className="text-[10.5px] text-[#FCD34D] bg-[#F59E0B]/10 border border-[#F59E0B]/20 rounded-lg px-2.5 py-1.5 leading-snug">
            USE_MOCK_MCP=true on server — calls stay honestly badged SIMULATED.
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <button
            type="button"
            onClick={onToggleSafeDemoMode}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white/80 hover:text-white transition"
          >
            {safeDemoMode ? (
              <Lock className="w-3 h-3 text-[#4ADE80]" strokeWidth={1.75} />
            ) : (
              <Unlock className="w-3 h-3 text-[#F87171]" strokeWidth={1.75} />
            )}
            Safe {safeDemoMode ? 'ON' : 'OFF'}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onDiscoverTools}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white/75 hover:text-white font-mono text-[10px] transition"
              title="Run MCP tools/list"
            >
              <RefreshCw className="w-3 h-3" strokeWidth={1.75} />
              tools/list
            </button>
            <button
              type="button"
              onClick={onClear}
              className="p-1.5 rounded-lg text-white/40 hover:text-[#F87171] hover:bg-white/[0.05] transition"
              aria-label="Clear logs"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      {/* Log Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {logs.length === 0 && (
          <div className="text-center text-[11.5px] text-white/40 py-10 leading-relaxed">
            No MCP calls yet.
            <br />
            Interact with Wave Hub or LoopBot to stream logs.
          </div>
        )}

        {logs.map((log, i) => {
          const isOpen = openId === log.id || (openId === null && i === 0);
          return (
            <div
              key={log.id}
              className="rounded-xl border border-white/[0.08] bg-white/[0.03] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : log.id)}
                className="w-full px-3 py-2.5 text-left hover:bg-white/[0.03] space-y-1 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium truncate">
                    {isOpen ? (
                      <ChevronDown className="w-3 h-3 text-white/40 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-white/40 shrink-0" />
                    )}
                    <span className="text-[#FB923C]">{log.server}</span>
                    <span className="text-white/90 truncate">{log.tool}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wide shrink-0 ${
                      log.mode === 'live'
                        ? 'bg-[#15803D]/25 text-[#86EFAC]'
                        : 'bg-[#B45309]/25 text-[#FCD34D]'
                    }`}
                  >
                    {log.mode === 'live' ? 'LIVE' : 'SIMULATED'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-white/40 pl-[18px] tabular-nums">
                  <span>
                    {log.status} · {log.latencyMs}ms
                  </span>
                  <span>{log.source}</span>
                </div>
              </button>

              {isOpen && (
                <div className="px-3 py-2.5 bg-[#0C0A09] border-t border-white/[0.06] space-y-2 text-[10px] font-mono">
                  {log.note && (
                    <div className="text-[#FCD34D] leading-snug font-sans text-[10.5px]">
                      {log.note}
                    </div>
                  )}
                  {log.error && (
                    <div className="text-[#FCA5A5] leading-snug font-sans text-[10.5px]">
                      Error: {log.error}
                    </div>
                  )}
                  <div>
                    <div className="text-white/35 mb-1 text-[9.5px] uppercase tracking-wider">
                      args
                    </div>
                    <pre className="text-[#BFDBFE] overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                      {JSON.stringify(log.args ?? {}, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-white/35 mb-1 text-[9.5px] uppercase tracking-wider">
                      response
                    </div>
                    <pre className="text-[#E7E1DA] overflow-x-auto whitespace-pre-wrap break-all max-h-40 leading-relaxed">
                      {log.truncatedResponse ||
                        JSON.stringify(log.response, null, 2).slice(0, 480)}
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
