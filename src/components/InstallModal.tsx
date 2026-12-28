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
        className="w-full max-w-md rounded-t-3xl border skin-surface p-6 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full opacity-30 bg-current sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="my decoder app icon"
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-2xl border skin-divider object-cover"
            />
            <div>
              <h2 id="install-modal-title" className="text-lg font-semibold">
                my decoder
              </h2>
              <p className="text-xs skin-text-muted">
                Offline-ready · Share Target enabled
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl skin-text-muted"
            aria-label="Close install dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {isInstalled ? (
            <div className="skin-encode-soft flex items-start gap-3 rounded-xl border p-3.5 text-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>my decoder is installed on this device and works offline.</p>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={async () => {
                const accepted = await onInstall();
                if (accepted) onClose();
              }}
              className="skin-btn-decode flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-transform active:scale-[0.98]"
            >
              <Download className="h-4 w-4" />
              Install on this device
            </button>
          ) : isIOS ? (
            <div className="skin-inset space-y-2.5 rounded-xl border p-4 text-sm">
              <p className="font-semibold">Install on iPhone or iPad</p>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed skin-text-secondary">
                <li>
                  Tap <span className="inline-flex items-center gap-1 font-medium"><Share className="inline h-3.5 w-3.5" /> Share</span> in Safari.
                </li>
                <li>Scroll down and choose <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch with the custom icon.</li>
              </ol>
            </div>
          ) : (
            <div className="skin-inset space-y-2.5 rounded-xl border p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold">
                <Smartphone className="h-4 w-4 skin-decode-text" />
                Install on Android or Desktop
              </p>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed skin-text-secondary">
                <li>Open this link in Chrome on your phone.</li>
                <li>Tap the menu (<strong>⋮</strong>) in the top right.</li>
                <li>Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              </ol>
            </div>
          )}

          <div className="border-t skin-divider pt-4">
            <p className="text-xs leading-relaxed skin-text-muted">
              Once installed, you can highlight text in WhatsApp or SMS and tap <strong>Share → my decoder</strong> to decode without copying manually.
            </p>

            <a
              href="/my-decoder-icon-1024.png"
              download="my-decoder-icon.png"
              className="skin-key mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium"
            >
              <ImageDown className="h-4 w-4 skin-decode-text" />
              Download App Icon (1024 × 1024 PNG)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
