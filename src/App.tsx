import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  KEYBOARD_THEMES,
} from './data/dictionaries';
import { IOSSettings } from './components/IOSSettings';
import { IPhoneSandbox } from './components/IPhoneSandbox';
import {
  ClipboardItem,
  KeyboardSettings,
  LanguageCode,
  LearnedWordEntry,
  TextShortcut,
} from './types/keyboard';

const STORAGE_KEYS = {
  settings: 'ios_kb_settings_v1',
  shortcuts: 'ios_kb_shortcuts_v1',
  clipboard: 'ios_kb_clipboard_v1',
  learned: 'ios_kb_learned_v1',
};

const INITIAL_CLIPBOARD: ClipboardItem[] = [
  {
    id: 'clip-1',
    text: 'السلام عليكم، سأكون متاحاً للاجتماع الساعة ١٠ صباحاً.',
    createdAt: Date.now() - 120000,
    pinned: true,
  },
  {
    id: 'clip-2',
    text: 'https://apple.com/ios/keyboard',
    createdAt: Date.now() - 360000,
  },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<KeyboardSettings>(() =>
    loadFromStorage<KeyboardSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [shortcuts, setShortcuts] = useState<TextShortcut[]>(() =>
    loadFromStorage<TextShortcut[]>(STORAGE_KEYS.shortcuts, DEFAULT_SHORTCUTS)
  );
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>(() =>
    loadFromStorage<ClipboardItem[]>(STORAGE_KEYS.clipboard, INITIAL_CLIPBOARD)
  );
  const [learnedWords, setLearnedWords] = useState<Record<string, LearnedWordEntry>>(() =>
    loadFromStorage<Record<string, LearnedWordEntry>>(STORAGE_KEYS.learned, {})
  );
  const [mobileSandboxOpen, setMobileSandboxOpen] = useState(false);

  // Sync dark class on <html> with selected iOS theme
  useEffect(() => {
    const isDark = KEYBOARD_THEMES[settings.themeId]?.isDark ?? false;
    document.documentElement.classList.toggle('dark', isDark);
  }, [settings.themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.shortcuts, JSON.stringify(shortcuts));
    } catch {
      // ignore
    }
  }, [shortcuts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clipboard, JSON.stringify(clipboardItems));
    } catch {
      // ignore
    }
  }, [clipboardItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.learned, JSON.stringify(learnedWords));
    } catch {
      // ignore
    }
  }, [learnedWords]);

  const handleUpdateSettings = useCallback(
    <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setShortcuts(DEFAULT_SHORTCUTS);
  }, []);

  const handleAddShortcut = useCallback((trigger: string, replacement: string) => {
    setShortcuts((prev) => [
      { id: `sc-${Date.now()}`, trigger, replacement },
      ...prev.filter((s) => s.trigger.toLowerCase() !== trigger.toLowerCase()),
    ]);
  }, []);

  const handleDeleteShortcut = useCallback((id: string) => {
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleCopyToClipboard = useCallback(
    (text: string) => {
      if (!settings.clipboardHistoryEnabled || settings.incognitoMode) return;
      const clean = text.trim();
      if (!clean) return;
      setClipboardItems((prev) => {
        const filtered = prev.filter((item) => item.text !== clean);
        const next: ClipboardItem[] = [
          { id: `clip-${Date.now()}`, text: clean, createdAt: Date.now() },
          ...filtered,
        ];
        return next.slice(0, settings.maxClipboardItems);
      });
    },
    [settings.clipboardHistoryEnabled, settings.incognitoMode, settings.maxClipboardItems]
  );

  const handleDeleteClipboardItem = useCallback((id: string) => {
    setClipboardItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleTogglePinClipboard = useCallback((id: string) => {
    setClipboardItems((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      );
      return updated.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    });
  }, []);

  const handleClearClipboard = useCallback(() => {
    setClipboardItems([]);
  }, []);

  const handleLearnWord = useCallback((word: string, lang: LanguageCode) => {
    const key = word.toLowerCase();
    setLearnedWords((prev) => {
      const existing = prev[key];
      return {
        ...prev,
        [key]: {
          word,
          lang,
          count: (existing?.count ?? 0) + 1,
          lastUsed: Date.now(),
        },
      };
    });
  }, []);

  const handleDeleteLearnedWord = useCallback((key: string) => {
    setLearnedWords((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleClearLearnedWords = useCallback(() => {
    setLearnedWords({});
  }, []);

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[var(--ios-bg-grouped)] text-[var(--ios-label)] transition-colors duration-200"
    >
      <div className="mx-auto flex max-w-[1320px] flex-col lg:flex-row lg:items-start lg:gap-10 lg:px-8 lg:py-6">
        {/* Primary Direct View: Apple iOS Settings Screen (No Main Menu) */}
        <div className="w-full lg:w-[56%] lg:overflow-hidden lg:rounded-[28px] lg:border lg:border-[var(--ios-separator)] lg:bg-[var(--ios-bg-grouped)] lg:shadow-sm">
          <IOSSettings
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={handleResetSettings}
            shortcuts={shortcuts}
            onAddShortcut={handleAddShortcut}
            onDeleteShortcut={handleDeleteShortcut}
            clipboardItems={clipboardItems}
            onClearClipboard={handleClearClipboard}
            onDeleteClipboardItem={handleDeleteClipboardItem}
            learnedWords={learnedWords}
            onDeleteLearnedWord={handleDeleteLearnedWord}
            onClearLearnedWords={handleClearLearnedWords}
            onOpenMobileKeyboard={() => setMobileSandboxOpen(true)}
          />
        </div>

        {/* Desktop Sticky Live iPhone Preview & Keyboard */}
        <aside className="hidden lg:sticky lg:top-6 lg:flex lg:w-[44%] lg:justify-center">
          <IPhoneSandbox
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            shortcuts={shortcuts}
            learnedWords={learnedWords}
            onLearnWord={handleLearnWord}
            clipboardItems={clipboardItems}
            onCopyToClipboard={handleCopyToClipboard}
            onDeleteClipboardItem={handleDeleteClipboardItem}
            onTogglePinClipboard={handleTogglePinClipboard}
          />
        </aside>
      </div>

      {/* Mobile Slide-Up Live Keyboard Test Sheet */}
      {mobileSandboxOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs lg:hidden">
          <div className="flex max-h-[96vh] w-full justify-center overflow-y-auto p-2 pt-6">
            <IPhoneSandbox
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              shortcuts={shortcuts}
              learnedWords={learnedWords}
              onLearnWord={handleLearnWord}
              clipboardItems={clipboardItems}
              onCopyToClipboard={handleCopyToClipboard}
              onDeleteClipboardItem={handleDeleteClipboardItem}
              onTogglePinClipboard={handleTogglePinClipboard}
              onCloseMobile={() => setMobileSandboxOpen(false)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
