import {CheckCircle2, Download, ImageDown, Share, Smartphone, X} from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
}

export function InstallModal({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
}: InstallModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-slate-700/60 bg-[#101c30] p-6 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="my decoder app icon"
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-700/70 bg-[#0c1729] object-cover"
            />
            <div>
              <h2 id="install-modal-title" className="text-lg font-semibold text-white">
                my decoder
              </h2>
              <p className="text-xs text-slate-400">
                Offline-ready · Home screen app
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close install dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {isInstalled ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <p>my decoder is already installed on this device and works offline.</p>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={async () => {
                const accepted = await onInstall();
                if (accepted) onClose();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
            >
              <Download className="h-4 w-4" />
              Install on this device
            </button>
          ) : isIOS ? (
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
              <p className="font-semibold text-white">Install on iPhone or iPad</p>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300">
                <li>
                  Tap the <span className="inline-flex items-center gap-1 font-medium text-white"><Share className="inline h-3.5 w-3.5" /> Share</span> button in Safari.
                </li>
                <li>Scroll down and choose <strong className="text-white">Add to Home Screen</strong>.</li>
                <li>Tap <strong className="text-white">Add</strong> to launch it with the custom icon.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
              <p className="flex items-center gap-2 font-semibold text-white">
                <Smartphone className="h-4 w-4 text-amber-400" />
                Install on Android or Desktop
              </p>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300">
                <li>Open this app link in Chrome on your Android phone.</li>
                <li>Tap the menu (<strong className="text-white">⋮</strong>) in the top right corner.</li>
                <li>Select <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
              </ol>
            </div>
          )}

          <div className="border-t border-slate-800 pt-4">
            <p className="text-xs leading-relaxed text-slate-400">
              This app is packaged as an installable web app (PWA) with full offline support and your custom app icon. To generate a standalone Android APK file later, open the live URL in PWABuilder or wrap it in Capacitor.
            </p>

            <a
              href="/my-decoder-icon-1024.png"
              download="my-decoder-icon.png"
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white"
            >
              <ImageDown className="h-4 w-4 text-amber-400" />
              Download App Icon (1024 × 1024 PNG)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
