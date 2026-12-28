import {useState} from 'react';
import {ArrowUpRight, Check, Copy, Star, Trash2} from 'lucide-react';
import type {CipherMethodId, HistoryEntry} from '../lib/decoder';
import {CIPHER_METHODS, getCipherMeta} from '../lib/ciphers';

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
  const [methodFilter, setMethodFilter] = useState<'all' | CipherMethodId>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const visibleEntries = entries
    .filter((entry) => (filter === 'pinned' ? entry.pinned : true))
    .filter((entry) =>
      methodFilter === 'all' ? true : (entry.methodId ?? 't9') === methodFilter,
    )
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="skin-inset flex items-center gap-1 rounded-lg border p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all' ? 'skin-btn-decode' : 'skin-text-muted'
            }`}
          >
            All ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pinned')}
            className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === 'pinned' ? 'skin-btn-decode' : 'skin-text-muted'
            }`}
          >
            Pinned ({entries.filter((e) => e.pinned).length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {entries.length > 0 && (
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'all' | CipherMethodId)}
              aria-label="Filter by method"
              className="skin-inset min-h-[34px] rounded-lg border px-2 text-xs focus:outline-none"
            >
              <option value="all">All methods</option>
              {CIPHER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortName}
                </option>
              ))}
            </select>
          )}

          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="skin-text-muted min-h-[34px] px-1.5 text-xs font-medium hover:underline whitespace-nowrap shrink-0"
            >
              Clear
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="skin-danger min-h-[34px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="skin-text-muted min-h-[34px] px-1.5 text-xs font-medium whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed skin-divider py-10 px-4 text-center">
          <p className="text-sm font-medium skin-text-secondary">
            {filter === 'pinned' ? 'No pinned entries yet' : 'No saved translations yet'}
          </p>
          <p className="mt-1 text-xs skin-text-muted">
            {filter === 'pinned'
              ? 'Star any translation to keep it quick to reach.'
              : 'Tap Decode / Encode & Save to store messages locally on this device.'}
          </p>
        </div>
      ) : (
        <div className="divide-y skin-divider border-t border-b">
          {visibleEntries.map((entry) => {
            const meta = getCipherMeta(entry.methodId ?? 't9');
            return (
              <div key={entry.id} className="group py-3">
                <div className="flex items-center justify-between gap-2 text-xs skin-text-muted">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={
                        entry.mode === 'decode'
                          ? 'font-medium skin-decode-text'
                          : 'font-medium skin-encode-text'
                      }
                    >
                      {entry.mode === 'decode' ? 'Decoded' : 'Encoded'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{meta.shortName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums shrink-0">{formatTimeAgo(entry.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePin(entry.id)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                        entry.pinned ? 'skin-decode-text' : 'skin-text-muted'
                      }`}
                      aria-label={entry.pinned ? 'Unpin entry' : 'Pin entry'}
                    >
                      <Star className={`h-4 w-4 ${entry.pinned ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy(entry.id, entry.output)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg skin-text-muted"
                      aria-label="Copy result"
                    >
                      {copiedId === entry.id ? (
                        <Check className="h-4 w-4 skin-encode-text" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg skin-text-muted hover:opacity-100"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLoad(entry)}
                  className="mt-1 flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs skin-text-muted">{entry.input}</p>
                    <p className="mt-0.5 truncate font-mono text-sm font-semibold">
                      {entry.output}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 skin-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
