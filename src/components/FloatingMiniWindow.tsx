import {useEffect, useRef, useState} from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  GripHorizontal,
  Maximize2,
  PictureInPicture2,
  X,
} from 'lucide-react';
import {CIPHER_METHODS, detectCipherFormat, runCipher} from '../lib/ciphers';
import type {CipherMethodId, DecoderMode} from '../lib/decoder';

interface FloatingMiniWindowProps {
  isOpen: boolean;
  onClose: () => void;
  onExpandToMain: (input: string, method: CipherMethodId, mode: DecoderMode) => void;
  onPopOutPiP: () => void;
  pipSupported: boolean;
  initialMethod: CipherMethodId;
  secretKey: string;
}

export function FloatingMiniWindow({
  isOpen,
  onClose,
  onExpandToMain,
  onPopOutPiP,
  pipSupported,
  initialMethod,
  secretKey,
}: FloatingMiniWindowProps) {
  const [method, setMethod] = useState<CipherMethodId>(initialMethod);
  const [mode, setMode] = useState<DecoderMode>('decode');
  const [text, setText] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [pos, setPos] = useState({x: 16, y: 84});
  const dragRef = useRef<{startX: number; startY: number; origX: number; origY: number} | null>(
    null,
  );

  useEffect(() => {
    setMethod(initialMethod);
  }, [initialMethod]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void runCipher(method, mode, text, {secretKey}).then((res) => {
      if (cancelled) return;
      setOutput(res.output);
      setError(res.error ?? '');
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, method, mode, text, secretKey]);

  if (!isOpen) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxX = Math.max(12, window.innerWidth - 332);
    const maxY = Math.max(12, window.innerHeight - 280);
    setPos({
      x: Math.min(maxX, Math.max(12, dragRef.current.origX + dx)),
      y: Math.min(maxY, Math.max(12, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) return;
      setText(clip);
      const detected = detectCipherFormat(clip);
      if (detected) {
        setMethod(detected);
        setMode('decode');
      }
    } catch {
      setError('Clipboard read blocked — paste manually in the box.');
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed z-40 w-[312px] max-w-[calc(100vw-24px)] rounded-2xl border skin-surface shadow-2xl shadow-black/40"
      style={{left: pos.x, top: pos.y}}
      role="region"
      aria-label="Floating quick decoder"
    >
      {/* Drag Handle Header */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="flex cursor-grab items-center justify-between gap-2 border-b skin-divider px-3 py-2 active:cursor-grabbing touch-none"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <GripHorizontal className="h-4 w-4 skin-text-muted" />
          <span>Quick Mini</span>
        </div>

        <div className="flex items-center gap-0.5">
          {pipSupported && (
            <button
              type="button"
              onClick={onPopOutPiP}
              className="flex h-8 w-8 items-center justify-center rounded-lg skin-text-muted hover:opacity-100"
              aria-label="Pop out floating window"
              title="Pop out above other windows"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onExpandToMain(text, method, mode)}
            className="flex h-8 w-8 items-center justify-center rounded-lg skin-text-muted hover:opacity-100"
            aria-label="Open in full decoder"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg skin-text-muted hover:opacity-100"
            aria-label="Close mini window"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5 p-3">
        <div className="flex items-center gap-1.5">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as CipherMethodId)}
            className="skin-inset h-9 flex-1 rounded-lg border px-2 text-xs font-medium focus:outline-none"
            aria-label="Cipher method"
          >
            {CIPHER_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.shortName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMode((prev) => (prev === 'decode' ? 'encode' : 'decode'))}
            className={`h-9 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
              mode === 'decode' ? 'skin-btn-decode' : 'skin-btn-encode'
            }`}
          >
            {mode === 'decode' ? 'Decode' : 'Encode'}
          </button>

          <button
            type="button"
            onClick={() => void handlePaste()}
            className="skin-key flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
            aria-label="Paste from clipboard"
            title="Paste & auto-detect"
          >
            <ClipboardPaste className="h-4 w-4" />
          </button>
        </div>

        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={mode === 'decode' ? 'Paste message to decode…' : 'Type message to encode…'}
          className="skin-inset w-full resize-none rounded-lg border px-2.5 py-2 font-mono text-xs focus:outline-none"
        />

        <div className="skin-inset flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2">
          <div className="min-w-0 flex-1 break-words font-mono text-xs leading-relaxed">
            {error ? (
              <span className="skin-danger-text">{error}</span>
            ) : output ? (
              <span className={mode === 'decode' ? 'skin-decode-text' : 'skin-encode-text'}>
                {output}
              </span>
            ) : (
              <span className="skin-text-muted">Result appears here</span>
            )}
          </div>
          <button
            type="button"
            disabled={!output}
            onClick={() => void handleCopy()}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md skin-text-muted disabled:opacity-30"
            aria-label="Copy mini result"
          >
            {copied ? <Check className="h-3.5 w-3.5 skin-encode-text" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
