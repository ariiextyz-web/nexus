import { useMemo, useState } from 'react';
import {
  Copy,
  RefreshCw,
  RotateCcw,
  Search,
  Skull,
} from 'lucide-react';
import type { PortProtocol, ProcessPortEntry } from '../types/nexus.ts';

interface ProcessPortsPageProps {
  ports: ProcessPortEntry[];
  loading: boolean;
  onRefresh: () => void;
  onResetMock: () => void;
  onCopyPort: (entry: ProcessPortEntry) => void;
  onKillProcess: (entry: ProcessPortEntry) => void;
}

export function ProcessPortsPage({
  ports,
  loading,
  onRefresh,
  onResetMock,
  onCopyPort,
  onKillProcess,
}: ProcessPortsPageProps) {
  const [query, setQuery] = useState('');
  const [protocolFilter, setProtocolFilter] = useState<'ALL' | PortProtocol>('ALL');

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return ports.filter((entry) => {
      if (protocolFilter !== 'ALL' && entry.protocol !== protocolFilter) {
        return false;
      }
      if (!trimmed) return true;
      return (
        String(entry.port).includes(trimmed) ||
        String(entry.pid).includes(trimmed) ||
        entry.processName.toLowerCase().includes(trimmed) ||
        entry.localAddress.toLowerCase().includes(trimmed) ||
        entry.status.toLowerCase().includes(trimmed)
      );
    });
  }, [ports, query, protocolFilter]);

  return (
    <div className="h-full min-h-0 flex flex-col gap-4 p-4 lg:p-5 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-semibold tracking-tight text-[#F3F4F6]">
            Process & Ports
          </h1>
          <p className="text-[12px] text-[#9CA3AF] mt-0.5 tabular-nums">
            {ports.length} active endpoints ·{' '}
            {ports.filter((p) => p.status === 'LISTENING').length} listening
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetMock}
            title="Restore default snapshot"
            className="h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#9CA3AF]" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Scan Ports</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg nexus-glass">
          {(['ALL', 'TCP', 'UDP'] as const).map((proto) => {
            const active = protocolFilter === proto;
            return (
              <button
                key={proto}
                type="button"
                onClick={() => setProtocolFilter(proto)}
                className={`h-7 px-3 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6] border border-transparent'
                }`}
              >
                {proto}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-[290px]">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter port, PID, atau nama proses..."
            className="w-full h-9 pl-8.5 pr-3 rounded-lg bg-black/35 border border-white/[0.09] text-[12.5px] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-amber-500/50 backdrop-blur-md"
          />
        </div>
      </div>

      {/* Dense Data Table */}
      <div className="nexus-glass-card rounded-xl flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="nexus-scroll flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#0B0D12]/92 backdrop-blur-md border-b border-white/[0.08]">
              <tr className="text-[11.5px] font-medium text-[#9CA3AF]">
                <th className="py-2.5 px-4 text-right w-[86px]">Port</th>
                <th className="py-2.5 px-4 text-right w-[84px]">PID</th>
                <th className="py-2.5 px-4">Process Name</th>
                <th className="py-2.5 px-4 w-[82px]">Protocol</th>
                <th className="py-2.5 px-4 hidden md:table-cell">Local Address</th>
                <th className="py-2.5 px-4 w-[118px]">Status</th>
                <th className="py-2.5 px-4 text-right hidden lg:table-cell w-[90px]">Mem</th>
                <th className="py-2.5 px-4 text-right w-[182px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-[12.5px]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-[#9CA3AF] text-[13px]"
                  >
                    Tidak ada port atau proses yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="h-[42px] hover:bg-white/[0.035] transition-colors"
                  >
                    <td className="px-4 font-mono tabular-nums font-semibold text-amber-300 text-right">
                      {entry.port}
                    </td>
                    <td className="px-4 font-mono tabular-nums text-[#D1D5DB] text-right">
                      {entry.pid}
                    </td>
                    <td className="px-4 font-medium text-[#F3F4F6] truncate max-w-[200px]">
                      {entry.processName}
                    </td>
                    <td className="px-4 font-mono text-[11.5px] text-[#D1D5DB]">
                      {entry.protocol}
                    </td>
                    <td className="px-4 font-mono text-[11.5px] text-[#9CA3AF] hidden md:table-cell">
                      {entry.localAddress}
                    </td>
                    <td className="px-4">
                      <span
                        className={`text-[11.5px] font-mono ${
                          entry.status === 'LISTENING'
                            ? 'text-emerald-300'
                            : 'text-[#D1D5DB]'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 font-mono tabular-nums text-[11.5px] text-[#9CA3AF] text-right hidden lg:table-cell">
                      {entry.memoryMb} MB
                    </td>
                    <td className="px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onCopyPort(entry)}
                          className="h-7 px-2.5 rounded-md inline-flex items-center gap-1 text-[11.5px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Port</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onKillProcess(entry)}
                          disabled={entry.pid === 4}
                          title={
                            entry.pid === 4
                              ? 'Protected System process'
                              : `Terminate PID ${entry.pid}`
                          }
                          className="h-7 px-2.5 rounded-md inline-flex items-center gap-1 text-[11.5px] font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          <Skull className="w-3 h-3" />
                          <span>Kill</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
