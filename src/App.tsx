import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  KEYBOARD_THEMES,
} from './data/dictionaries';
import { KeyboardSettingsView } from './components/KeyboardSettingsView';
import { PhonePreview } from './components/PhonePreview';
import {
  ClipboardItem,
  KeyboardSettings,
  LanguageCode,
  LearnedWordEntry,
  TextShortcut,
} from './types/keyboard';

const STORAGE_KEYS = {
  settings: 'smart_kb_settings_v2',
  shortcuts: 'smart_kb_shortcuts_v2',
  clipboard: 'smart_kb_clipboard_v2',
  learned: 'smart_kb_learned_v2',
};

const INITIAL_CLIPBOARD: ClipboardItem[] = [
  {
    id: 'clip-1',
    text: 'السلام عليكم، سأكون متاحاً للاجتماع الساعة 10 صباحاً.',
    createdAt: Date.now() - 120000,
    pinned: true,
  },
  {
    id: 'clip-2',
    text: 'مرحباً بك في Open-Keybord ✨',
    createdAt: Date.now() - 360000,
  },
];

function loadSettingsFromStorage(): KeyboardSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const merged = { ...DEFAULT_SETTINGS, ...parsed };

    // Migrate legacy numeralStyle ('western' -> 'arabic', 'arabic-indic' -> 'indic')
    if (parsed.numeralStyle === 'western') merged.numeralStyle = 'arabic';
    else if (parsed.numeralStyle === 'arabic-indic') merged.numeralStyle = 'indic';
    else if (merged.numeralStyle !== 'arabic' && merged.numeralStyle !== 'indic') {
      merged.numeralStyle = DEFAULT_SETTINGS.numeralStyle;
    }

    // Restrict enabledLanguages to ['ar', 'en'] only
    const validLangs = Array.isArray(merged.enabledLanguages)
      ? merged.enabledLanguages.filter((l): l is LanguageCode => l === 'ar' || l === 'en')
      : [];
    merged.enabledLanguages = validLangs.length > 0 ? validLangs : ['ar', 'en'];

    if (!merged.enabledLanguages.includes(merged.primaryLanguage)) {
      merged.primaryLanguage = merged.enabledLanguages[0];
    }

    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadArrayFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<KeyboardSettings>(loadSettingsFromStorage);
  const [shortcuts, setShortcuts] = useState<TextShortcut[]>(() =>
    loadArrayFromStorage<TextShortcut[]>(STORAGE_KEYS.shortcuts, DEFAULT_SHORTCUTS)
  );
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>(() =>
    loadArrayFromStorage<ClipboardItem[]>(STORAGE_KEYS.clipboard, INITIAL_CLIPBOARD)
  );
  const [learnedWords, setLearnedWords] = useState<Record<string, LearnedWordEntry>>(() => {
    const raw = loadArrayFromStorage<Record<string, LearnedWordEntry>>(STORAGE_KEYS.learned, {});
    const clean: Record<string, LearnedWordEntry> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v && (v.lang === 'ar' || v.lang === 'en')) {
        clean[k] = v;
      }
    }
    return clean;
  });
  const [mobileSandboxOpen, setMobileSandboxOpen] = useState(false);

  useEffect(() => {
    const isDark = KEYBOARD_THEMES[settings.themeId]?.isDark ?? false;
    document.documentElement.classList.toggle('dark', isDark);
  }, [settings.themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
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
      className="min-h-screen bg-[var(--kb-bg-grouped)] text-[var(--kb-label)] transition-colors duration-200"
    >
      <div className="mx-auto flex max-w-[1320px] flex-col lg:flex-row lg:items-start lg:gap-10 lg:px-8 lg:py-6">
        <div className="w-full lg:w-[56%] lg:overflow-hidden lg:rounded-[28px] lg:border lg:border-[var(--kb-separator)] lg:bg-[var(--kb-bg-grouped)] lg:shadow-sm">
          <KeyboardSettingsView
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

        <aside className="hidden lg:sticky lg:top-6 lg:flex lg:w-[44%] lg:justify-center">
          <PhonePreview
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

      {mobileSandboxOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs lg:hidden">
          <div className="flex max-h-[96vh] w-full justify-center overflow-y-auto p-2 pt-6">
            <PhonePreview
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
