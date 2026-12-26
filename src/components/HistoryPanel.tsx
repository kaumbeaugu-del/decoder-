import {useState} from 'react';
import {ArrowUpRight, Check, Copy, Star, Trash2} from 'lucide-react';
import type {HistoryEntry} from '../lib/decoder';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onLoad: (entry: HistoryEntry) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatTimeAgo(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function HistoryPanel({
  entries,
  onLoad,
  onTogglePin,
  onDelete,
  onClearAll,
}: HistoryPanelProps) {
  const [filter, setFilter] = useState<'all' | 'pinned'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const visibleEntries = entries
    .filter((entry) => (filter === 'pinned' ? entry.pinned : true))
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt - a.createdAt;
    });

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Clipboard API may fail in insecure contexts
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-slate-700/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pinned')}
            className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === 'pinned'
                ? 'bg-slate-700/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pinned ({entries.filter((e) => e.pinned).length})
          </button>
        </div>

        {entries.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-[36px] px-2 text-xs font-medium text-slate-400 transition-colors hover:text-rose-400 whitespace-nowrap shrink-0"
          >
            Clear all
          </button>
        )}

        {confirmClear && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="min-h-[36px] rounded-md bg-rose-500/20 px-2.5 text-xs font-medium text-rose-300 hover:bg-rose-500/30 whitespace-nowrap shrink-0"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-[36px] px-2 text-xs font-medium text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 py-10 px-4 text-center">
          <p className="text-sm font-medium text-slate-300">
            {filter === 'pinned' ? 'No pinned entries yet' : 'No saved translations yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {filter === 'pinned'
              ? 'Star any translation to keep it quick to reach.'
              : 'Press Decode, Encode, or Save to store messages locally on this device.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
          {visibleEntries.map((entry) => (
            <div key={entry.id} className="group py-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      entry.mode === 'decode'
                        ? 'font-medium text-amber-400'
                        : 'font-medium text-emerald-400'
                    }
                  >
                    {entry.mode === 'decode' ? 'Decoded' : 'Encoded'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTimeAgo(entry.createdAt)}</span>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onTogglePin(entry.id)}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      entry.pinned
                        ? 'text-amber-400 hover:bg-amber-500/10'
                        : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                    aria-label={entry.pinned ? 'Unpin entry' : 'Pin entry'}
                  >
                    <Star className={`h-4 w-4 ${entry.pinned ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy(entry.id, entry.output)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                    aria-label="Copy result"
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onLoad(entry)}
                className="mt-1 flex w-full items-center justify-between gap-3 rounded-lg py-1.5 text-left transition-colors hover:text-white"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs text-slate-400">{entry.input}</p>
                  <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-100">
                    {entry.output}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-400" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
