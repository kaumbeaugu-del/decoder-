import {
  ChevronRight,
  Globe,
  HelpCircle,
  Info,
  Layers,
  Lightbulb,
  MessageCircle,
  Settings,
  X,
} from 'lucide-react';
import type {AppLanguage, Translations} from '../lib/i18n';

export type DrawerDestination =
  | 'decoder'
  | 'methods'
  | 'settings'
  | 'update'
  | 'support'
  | 'about';

interface AppDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  t: Translations;
  onNavigate: (dest: DrawerDestination) => void;
  onStartGuide: () => void;
  appVersion: string;
}

export function AppDrawer({
  isOpen,
  onClose,
  language,
  onChangeLanguage,
  t,
  onNavigate,
  onStartGuide,
  appVersion,
}: AppDrawerProps) {
  if (!isOpen) return null;

  const go = (dest: DrawerDestination) => {
    onNavigate(dest);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="App menu"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-[290px] max-w-[82vw] flex-col border-r skin-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b skin-divider px-5 py-4 pt-safe">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="my decoder"
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-xl border skin-divider object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight">my decoder</p>
              <p className="text-xs skin-text-muted tabular-nums">{appVersion}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl skin-text-muted hover:opacity-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Menu List — matching clean icon + label + chevron layout */}
        <nav className="flex-1 overflow-y-auto py-2">
          {/* Language row with inline EN / SW toggle */}
          <div className="flex min-h-[54px] items-center justify-between gap-3 px-5 py-2">
            <div className="flex items-center gap-3.5">
              <Globe className="h-5 w-5 shrink-0 skin-text-secondary" />
              <span className="text-sm font-medium">{t.language}</span>
            </div>

            <div className="skin-inset flex rounded-lg border p-0.5">
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  language === 'en' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('sw')}
                className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  language === 'sw' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                SW
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => go('methods')}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <Layers className="h-5 w-5 shrink-0 skin-decode-text" />
              <span className="text-sm font-medium">{t.methods}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>

          <button
            type="button"
            onClick={() => go('settings')}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <Settings className="h-5 w-5 shrink-0 skin-text-secondary" />
              <span className="text-sm font-medium">{t.settings}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartGuide();
            }}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <HelpCircle className="h-5 w-5 shrink-0 skin-text-secondary" />
              <span className="text-sm font-medium">{t.guide}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>

          <button
            type="button"
            onClick={() => go('update')}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <Lightbulb className="h-5 w-5 shrink-0 skin-text-secondary" />
              <span className="text-sm font-medium">{t.update}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>

          <div className="my-2 border-t skin-divider" />

          <button
            type="button"
            onClick={() => go('support')}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <MessageCircle className="h-5 w-5 shrink-0 skin-encode-text" />
              <span className="text-sm font-medium">{t.contactSupport}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>

          <button
            type="button"
            onClick={() => go('about')}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 text-left transition-colors hover:bg-black/10"
          >
            <span className="flex items-center gap-3.5">
              <Info className="h-5 w-5 shrink-0 skin-text-secondary" />
              <span className="text-sm font-medium">{t.about}</span>
            </span>
            <ChevronRight className="h-4 w-4 skin-text-muted" />
          </button>
        </nav>

        <div className="border-t skin-divider px-5 py-3.5 text-xs skin-text-muted pb-safe">
          kaumbe.augu@gmail.com
        </div>
      </aside>
    </div>
  );
}
