import {useEffect, useLayoutEffect, useState} from 'react';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';
import type {Translations} from '../lib/i18n';

export const GUIDE_DONE_KEY = 'my_decoder_tour_v2_done';

interface TourStep {
  selector: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="menu"]',
    title: '1. Open the Menu',
    description:
      'Tap here anytime for Language (EN/SW), Settings (10 Skins & PIN/Biometric Lock), Encode Methods, Updates, Guide, and Contact & Support.',
  },
  {
    selector: '[data-tour="method"]',
    title: '2. Cipher Method',
    description:
      'Shows the method currently in use. Tap this box to see all 8 methods (T9+, Emoji, AES-256, Hidden, Morse, Bin/Hex, Shift, Base64) with simple explanations.',
  },
  {
    selector: '[data-tour="mode"]',
    title: '3. Decode or Encode',
    description:
      'Switch between Decode (turn a secret code back into text) and Encode (lock or hide your message).',
  },
  {
    selector: '[data-tour="paste"]',
    title: '4. Quick Paste',
    description:
      'Copied a message from WhatsApp or SMS? Tap Paste to bring it in and automatically detect which cipher method was used.',
  },
  {
    selector: '[data-tour="input"]',
    title: '5. Message Box',
    description:
      'Type or paste any text, numbers, special symbols, or emojis — all 8 methods preserve them cleanly.',
  },
  {
    selector: '[data-tour="result"]',
    title: '6. Result, Copy & Share',
    description:
      'Your result appears here immediately. Tap Copy or Share to send it right back to WhatsApp or SMS.',
  },
];

interface OnboardingGuideProps {
  isOpen: boolean;
  onFinish: () => void;
  t: Translations;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingGuide({isOpen, onFinish, t}: OnboardingGuideProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Locate and scroll the active target element into view
  useLayoutEffect(() => {
    if (!isOpen) return;

    const measure = () => {
      const el = document.querySelector(step.selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      const pad = 6;
      setRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: Math.min(window.innerWidth - 8, r.width + pad * 2),
        height: r.height + pad * 2,
      });
    };

    const el = document.querySelector(step.selector) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }

    const timer = window.setTimeout(measure, 180);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, step.selector]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Position tooltip card cleanly below or above the spotlight so it never hides the target
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 720;
  const cardTop = (() => {
    if (!rect) return '50%';
    const spaceBelow = viewportH - (rect.top + rect.height);
    if (spaceBelow >= 210) {
      return `${Math.min(viewportH - 220, rect.top + rect.height + 14)}px`;
    }
    return `${Math.max(12, rect.top - 205)}px`;
  })();

  const handleClose = () => {
    setStepIndex(0);
    onFinish();
  };

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-step-title"
    >
      {/* Dimmed backdrop when no element rect found */}
      {!rect && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          onClick={handleClose}
        />
      )}

      {/* Real element spotlight cutout using oversized box-shadow */}
      {rect && (
        <div
          className="pointer-events-none fixed rounded-2xl transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
            border: '2px solid var(--accent-decode)',
          }}
        />
      )}

      {/* Clickable Tour Tooltip Card */}
      <div
        className={`fixed left-1/2 w-[calc(100vw-24px)] max-w-sm -translate-x-1/2 rounded-2xl border skin-surface p-5 shadow-2xl transition-all duration-200 ${
          !rect ? '-translate-y-1/2' : ''
        }`}
        style={{top: cardTop}}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium skin-text-muted tabular-nums">
            Step {stepIndex + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-xs font-semibold skin-text-muted hover:underline"
          >
            <span>{t.skip}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clickable step progress bar */}
        <div className="mt-2.5 grid grid-cols-6 gap-1">
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIndex(idx)}
              className="h-1.5 rounded-full transition-colors"
              style={{
                backgroundColor:
                  idx <= stepIndex ? 'var(--accent-decode)' : 'var(--border-strong)',
              }}
              aria-label={`Jump to step ${idx + 1}`}
            />
          ))}
        </div>

        <h2 id="tour-step-title" className="mt-3.5 text-base font-bold leading-snug">
          {step.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed skin-text-secondary sm:text-sm">
          {step.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="skin-key flex min-h-[42px] items-center gap-1 rounded-xl border px-3.5 text-xs font-semibold disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{t.back}</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={handleClose}
              className="skin-btn-encode flex min-h-[42px] flex-1 items-center justify-center rounded-xl px-4 text-xs font-semibold active:scale-[0.98]"
            >
              {t.finish}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
              className="skin-btn-decode flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-xl px-4 text-xs font-semibold active:scale-[0.98]"
            >
              <span>{t.next}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
