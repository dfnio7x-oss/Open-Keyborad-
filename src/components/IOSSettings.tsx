import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ClipboardList,
  Eye,
  EyeOff,
  Globe,
  Hand,
  Hash,
  Keyboard,
  Languages,
  Lock,
  Mic,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Vibrate,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import {
  ACCENT_COLORS,
  KEYBOARD_THEMES,
  LANGUAGE_META,
} from '../data/dictionaries';
import {
  AccentColorId,
  ClipboardItem,
  KeyboardHeightPreset,
  KeyboardSettings,
  KeyboardThemeId,
  LanguageCode,
  LearnedWordEntry,
  NumeralStyle,
  OneHandedMode,
  SoundVolume,
  TextShortcut,
} from '../types/keyboard';
import { DropdownOption, IOSDropdown, IOSIconBadge, IOSSwitch } from './IOSControls';

interface IOSSettingsProps {
  settings: KeyboardSettings;
  onUpdateSettings: <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => void;
  onResetSettings: () => void;
  shortcuts: TextShortcut[];
  onAddShortcut: (trigger: string, replacement: string) => void;
  onDeleteShortcut: (id: string) => void;
  clipboardItems: ClipboardItem[];
  onClearClipboard: () => void;
  onDeleteClipboardItem: (id: string) => void;
  learnedWords: Record<string, LearnedWordEntry>;
  onDeleteLearnedWord: (key: string) => void;
  onClearLearnedWords: () => void;
  onOpenMobileKeyboard?: () => void;
}

type SettingsSubPage = 'root' | 'shortcuts' | 'learned' | 'clipboard';

export const IOSSettings: React.FC<IOSSettingsProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  shortcuts,
  onAddShortcut,
  onDeleteShortcut,
  clipboardItems,
  onClearClipboard,
  onDeleteClipboardItem,
  learnedWords,
  onDeleteLearnedWord,
  onClearLearnedWords,
  onOpenMobileKeyboard,
}) => {
  const [subPage, setSubPage] = useState<SettingsSubPage>('root');
  const [newTrigger, setNewTrigger] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const learnedList = Object.entries(learnedWords).sort(
    ([, a], [, b]) => b.count - a.count
  );

  const themeOptions: DropdownOption<KeyboardThemeId>[] = Object.values(KEYBOARD_THEMES).map(
    (t) => ({
      value: t.id,
      label: t.nameAr,
      swatch: t.backdrop,
    })
  );

  const accentOptions: DropdownOption<AccentColorId>[] = Object.entries(ACCENT_COLORS).map(
    ([id, info]) => ({
      value: id as AccentColorId,
      label: info.nameAr,
      swatch: info.hex,
    })
  );

  const heightOptions: DropdownOption<KeyboardHeightPreset>[] = [
    { value: 'compact', label: 'مضغوط (90%)' },
    { value: 'standard', label: 'قياسي iOS (100%)' },
    { value: 'tall', label: 'مريح / كبير (112%)' },
  ];

  const oneHandedOptions: DropdownOption<OneHandedMode>[] = [
    { value: 'off', label: 'إيقاف (العرض الكامل)' },
    { value: 'right', label: 'اليد اليمنى' },
    { value: 'left', label: 'اليد اليسرى' },
  ];

  const soundVolumeOptions: DropdownOption<SoundVolume>[] = [
    { value: 'low', label: 'هادئ' },
    { value: 'medium', label: 'متوسط (آيفون)' },
    { value: 'high', label: 'واضح' },
  ];

  const primaryLangOptions: DropdownOption<LanguageCode>[] = settings.enabledLanguages.map(
    (code) => ({
      value: code,
      label: `${LANGUAGE_META[code].nameAr} (${LANGUAGE_META[code].nativeName})`,
    })
  );

  const numeralOptions: DropdownOption<NumeralStyle>[] = [
    { value: 'western', label: 'أرقام غربية (1 2 3)' },
    { value: 'arabic-indic', label: 'أرقام عربية (١ ٢ ٣)' },
  ];

  const toggleLanguage = (code: LanguageCode) => {
    const exists = settings.enabledLanguages.includes(code);
    if (exists) {
      if (settings.enabledLanguages.length <= 1) return; // Must keep at least 1
      const next = settings.enabledLanguages.filter((l) => l !== code);
      onUpdateSettings('enabledLanguages', next);
      if (settings.primaryLanguage === code) {
        onUpdateSettings('primaryLanguage', next[0]);
      }
    } else {
      onUpdateSettings('enabledLanguages', [...settings.enabledLanguages, code]);
    }
  };

  const handleShortcutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trig = newTrigger.trim();
    const repl = newReplacement.trim();
    if (!trig || !repl) return;
    onAddShortcut(trig, repl);
    setNewTrigger('');
    setNewReplacement('');
  };

  // Sub-pages (Apple pushed navigation stack style)
  if (subPage === 'shortcuts') {
    return (
      <div className="flex flex-col pb-10">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--ios-separator)] bg-[#F2F2F7]/85 px-4 py-3 backdrop-blur-xl dark:bg-black/85">
          <button
            type="button"
            onClick={() => setSubPage('root')}
            className="flex min-h-[40px] items-center gap-0.5 text-[17px] font-normal text-[#007AFF] dark:text-[#0A84FF]"
          >
            <ChevronLeft className="h-5 w-5 rotate-180" />
            <span>الإعدادات</span>
          </button>
          <h2 className="text-[17px] font-semibold text-black dark:text-white">
            استبدال النص والاختصارات
          </h2>
          <div className="w-16" />
        </div>

        <div className="space-y-6 px-4 pt-5">
          <form onSubmit={handleShortcutSubmit}>
            <p className="mb-2 px-4 text-[13px] text-[var(--ios-secondary-label)]">
              إضافة اختصار جديد
            </p>
            <div className="overflow-hidden rounded-[12px] bg-[var(--ios-card-bg)]">
              <div className="flex items-center justify-between border-b border-[var(--ios-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px] text-black dark:text-white">
                  العبارة الكاملة
                </label>
                <input
                  type="text"
                  value={newReplacement}
                  onChange={(e) => setNewReplacement(e.target.value)}
                  placeholder="مثال: السلام عليكم ورحمة الله"
                  className="flex-1 bg-transparent text-left text-[15px] text-black placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between border-b border-[var(--ios-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px] text-black dark:text-white">
                  الاختصار
                </label>
                <input
                  type="text"
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value)}
                  placeholder="مثال: سل"
                  className="flex-1 bg-transparent text-left text-[15px] text-black placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={!newTrigger.trim() || !newReplacement.trim()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 px-4 py-2.5 text-[16px] font-medium text-[#007AFF] transition-opacity disabled:opacity-40 dark:text-[#0A84FF]"
              >
                <Plus className="h-4 w-4" />
                <span>حفظ الاختصار</span>
              </button>
            </div>
          </form>

          <div>
            <p className="mb-2 px-4 text-[13px] text-[var(--ios-secondary-label)]">
              الاختصارات المحفوظة ({shortcuts.length})
            </p>
            <div className="overflow-hidden rounded-[12px] bg-[var(--ios-card-bg)]">
              {shortcuts.length === 0 ? (
                <div className="px-4 py-6 text-center text-[15px] text-[var(--ios-secondary-label)]">
                  لا توجد اختصارات محفوظة بعد.
                </div>
              ) : (
                shortcuts.map((sc, idx) => (
                  <div
                    key={sc.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      idx < shortcuts.length - 1 ? 'border-b border-[var(--ios-separator)]' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-medium text-black dark:text-white">
                        {sc.trigger}
                      </div>
                      <div className="truncate text-[13px] text-[var(--ios-secondary-label)]">
                        {sc.replacement}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteShortcut(sc.id)}
                      aria-label={`حذف ${sc.trigger}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#FF3B30] hover:bg-[#FF3B30]/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
            <p className="mt-2 px-4 text-[12.5px] leading-relaxed text-[var(--ios-secondary-label)]">
              عند كتابة الاختصار ثم الضغط على مسافة، سيتم استبداله تلقائياً بالعبارة الكاملة.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (subPage === 'learned') {
    return (
      <div className="flex flex-col pb-10">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--ios-separator)] bg-[#F2F2F7]/85 px-4 py-3 backdrop-blur-xl dark:bg-black/85">
          <button
            type="button"
            onClick={() => setSubPage('root')}
            className="flex min-h-[40px] items-center gap-0.5 text-[17px] font-normal text-[#007AFF] dark:text-[#0A84FF]"
          >
            <ChevronLeft className="h-5 w-5 rotate-180" />
            <span>الإعدادات</span>
          </button>
          <h2 className="text-[17px] font-semibold text-black dark:text-white">
            القاموس المتعلّم
          </h2>
          <button
            type="button"
            onClick={onClearLearnedWords}
            disabled={learnedList.length === 0}
            className="min-h-[40px] text-[15px] text-[#FF3B30] disabled:opacity-35"
          >
            مسح الكل
          </button>
        </div>

        <div className="space-y-4 px-4 pt-5">
          <p className="px-4 text-[13px] text-[var(--ios-secondary-label)]">
            يتعلّم الكيبورد الكلمات التي تكتبها باستمرار ليرفع أولويتها في التصحيح التلقائي والاقتراحات ({learnedList.length} كلمة).
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--ios-card-bg)]">
            {learnedList.length === 0 ? (
              <div className="px-4 py-8 text-center text-[15px] text-[var(--ios-secondary-label)]">
                لم يتم تسجيل كلمات مخصصة بعد. اكتب في حقل التجربة وسيبدأ الكيبورد بتعلّم أسلوبك فوراً.
              </div>
            ) : (
              learnedList.map(([key, entry], idx) => (
                <div
                  key={key}
                  className={`flex items-center justify-between px-4 py-3 ${
                    idx < learnedList.length - 1 ? 'border-b border-[var(--ios-separator)]' : ''
                  }`}
                >
                  <div>
                    <span className="text-[16px] font-medium text-black dark:text-white">
                      {entry.word}
                    </span>
                    <span className="mr-2 text-[12.5px] text-[var(--ios-secondary-label)] tabular-nums">
                      {LANGUAGE_META[entry.lang].nameAr} · {entry.count}×
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteLearnedWord(key)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#8E8E93] hover:bg-black/5 hover:text-[#FF3B30]"
                    aria-label={`حذف ${entry.word}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (subPage === 'clipboard') {
    return (
      <div className="flex flex-col pb-10">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--ios-separator)] bg-[#F2F2F7]/85 px-4 py-3 backdrop-blur-xl dark:bg-black/85">
          <button
            type="button"
            onClick={() => setSubPage('root')}
            className="flex min-h-[40px] items-center gap-0.5 text-[17px] font-normal text-[#007AFF] dark:text-[#0A84FF]"
          >
            <ChevronLeft className="h-5 w-5 rotate-180" />
            <span>الإعدادات</span>
          </button>
          <h2 className="text-[17px] font-semibold text-black dark:text-white">
            سجل الحافظة
          </h2>
          <button
            type="button"
            onClick={onClearClipboard}
            disabled={clipboardItems.length === 0}
            className="min-h-[40px] text-[15px] text-[#FF3B30] disabled:opacity-35"
          >
            إفراغ
          </button>
        </div>

        <div className="space-y-4 px-4 pt-5">
          <div className="overflow-hidden rounded-[12px] bg-[var(--ios-card-bg)]">
            {clipboardItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-[15px] text-[var(--ios-secondary-label)]">
                الحافظة فارغة حالياً.
              </div>
            ) : (
              clipboardItems.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    idx < clipboardItems.length - 1 ? 'border-b border-[var(--ios-separator)]' : ''
                  }`}
                >
                  <p className="min-w-0 flex-1 truncate text-[15px] text-black dark:text-white">
                    {item.text}
                  </p>
                  <button
                    type="button"
                    onClick={() => onDeleteClipboardItem(item.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8E8E93] hover:text-[#FF3B30]"
                    aria-label="حذف من الحافظة"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Root iOS Settings View (Directly opens here, no main menu!)
  return (
    <div className="flex flex-col pb-12">
      {/* iOS Settings Large Title Header */}
      <header className="sticky top-0 z-20 border-b border-[var(--ios-separator)] bg-[#F2F2F7]/90 px-4 pt-4 pb-3 backdrop-blur-xl dark:bg-black/90">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-black dark:text-white sm:text-[32px]">
              إعدادات الكيبورد
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--ios-secondary-label)]">
              التحكم الكامل في لوحة مفاتيح آيفون
            </p>
          </div>
          {onOpenMobileKeyboard && (
            <button
              type="button"
              onClick={onOpenMobileKeyboard}
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2 text-[14px] font-medium text-white shadow-xs transition-transform active:scale-95 lg:hidden dark:bg-[#0A84FF]"
            >
              <Keyboard className="h-4 w-4" />
              <span>تجربة الكيبورد</span>
            </button>
          )}
        </div>
      </header>

      <div className="space-y-7 px-4 pt-5">
        {/* SECTION 1: المظهر (Appearance) */}
        <section aria-labelledby="section-appearance">
          <h2
            id="section-appearance"
            className="mb-2 px-4 text-[13px] font-medium text-[var(--ios-secondary-label)]"
          >
            المظهر
          </h2>
          <div className="rounded-[12px] bg-[var(--ios-card-bg)]">
            {/* Theme Dropdown */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#5856D6">
                  <Palette className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">السمة والألوان</span>
              </div>
              <IOSDropdown
                value={settings.themeId}
                options={themeOptions}
                onChange={(val) => onUpdateSettings('themeId', val)}
                ariaLabel="اختيار سمة الكيبورد"
              />
            </div>

            {/* Quick Theme Swatch Strip */}
            <div className="border-b border-[var(--ios-separator)] px-4 py-3">
              <div className="grid grid-cols-6 gap-2">
                {Object.values(KEYBOARD_THEMES).map((theme) => {
                  const active = settings.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onUpdateSettings('themeId', theme.id)}
                      title={theme.nameAr}
                      className={`group flex flex-col items-center gap-1 rounded-xl p-1.5 transition-all ${
                        active
                          ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
                          : 'hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <div
                        className="flex h-9 w-full flex-col justify-between overflow-hidden rounded-lg border border-black/10 p-1 dark:border-white/15"
                        style={{ backgroundColor: theme.backdrop }}
                      >
                        <div className="flex gap-0.5">
                          <span
                            className="h-2 flex-1 rounded-[2px]"
                            style={{ backgroundColor: theme.keyBg }}
                          />
                          <span
                            className="h-2 flex-1 rounded-[2px]"
                            style={{ backgroundColor: theme.keyBg }}
                          />
                          <span
                            className="h-2 flex-1 rounded-[2px]"
                            style={{ backgroundColor: theme.keyBg }}
                          />
                        </div>
                        <div className="flex gap-0.5">
                          <span
                            className="h-2 w-2.5 rounded-[2px]"
                            style={{ backgroundColor: theme.specialKeyBg }}
                          />
                          <span
                            className="h-2 flex-1 rounded-[2px]"
                            style={{ backgroundColor: theme.keyBg }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#FF2D55">
                  <Sparkles className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">لون التمييز</span>
              </div>
              <IOSDropdown
                value={settings.accentColor}
                options={accentOptions}
                onChange={(val) => onUpdateSettings('accentColor', val)}
                ariaLabel="لون التمييز"
              />
            </div>

            {/* Keyboard Height Preset */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#007AFF">
                  <SlidersHorizontal className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">حجم الكيبورد</span>
              </div>
              <IOSDropdown
                value={settings.heightPreset}
                options={heightOptions}
                onChange={(val) => {
                  onUpdateSettings('heightPreset', val);
                  onUpdateSettings(
                    'customHeightScale',
                    val === 'compact' ? 0.9 : val === 'tall' ? 1.12 : 1.0
                  );
                }}
                ariaLabel="حجم الكيبورد"
              />
            </div>

            {/* Fine Height Slider */}
            <div className="border-b border-[var(--ios-separator)] px-4 py-3">
              <div className="mb-1.5 flex items-center justify-between text-[13px] text-[var(--ios-secondary-label)]">
                <span>ضبط الارتفاع الدقيق</span>
                <span className="tabular-nums font-medium text-black dark:text-white">
                  {Math.round(settings.customHeightScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={85}
                max={120}
                step={1}
                value={Math.round(settings.customHeightScale * 100)}
                onChange={(e) => {
                  const pct = Number(e.target.value) / 100;
                  onUpdateSettings('customHeightScale', pct);
                  if (pct < 0.95) onUpdateSettings('heightPreset', 'compact');
                  else if (pct > 1.06) onUpdateSettings('heightPreset', 'tall');
                  else onUpdateSettings('heightPreset', 'standard');
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                aria-label="نسبة ارتفاع الكيبورد"
              />
            </div>

            {/* One-Handed Mode */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#30B0C7">
                  <Hand className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الكتابة بيد واحدة</span>
              </div>
              <IOSDropdown
                value={settings.oneHandedMode}
                options={oneHandedOptions}
                onChange={(val) => onUpdateSettings('oneHandedMode', val)}
                ariaLabel="وضع اليد الواحدة"
              />
            </div>

            {/* Key Popup Preview */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#FF9500">
                  <Eye className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">معاينة الأحرف عند الضغط</span>
              </div>
              <IOSSwitch
                checked={settings.keyPopupPreview}
                onChange={(val) => onUpdateSettings('keyPopupPreview', val)}
                ariaLabel="معاينة الأحرف عند الضغط"
              />
            </div>

            {/* Number Row */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#8E8E93">
                  <Hash className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">صف الأرقام الدائم</span>
              </div>
              <IOSSwitch
                checked={settings.showNumberRow}
                onChange={(val) => onUpdateSettings('showNumberRow', val)}
                ariaLabel="صف الأرقام الدائم"
              />
            </div>
          </div>
        </section>

        {/* SECTION 2: الكتابة (Typing) */}
        <section aria-labelledby="section-typing">
          <h2
            id="section-typing"
            className="mb-2 px-4 text-[13px] font-medium text-[var(--ios-secondary-label)]"
          >
            الكتابة
          </h2>
          <div className="rounded-[12px] bg-[var(--ios-card-bg)]">
            {/* Smart Autocorrect */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#34C759">
                  <Type className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">التصحيح التلقائي الذكي</span>
              </div>
              <IOSSwitch
                checked={settings.smartAutocorrect}
                onChange={(val) => onUpdateSettings('smartAutocorrect', val)}
                ariaLabel="التصحيح التلقائي الذكي"
              />
            </div>

            {/* Learn User Style */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#AF52DE">
                  <BookOpen className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">التعلّم من أسلوب المستخدم</span>
              </div>
              <IOSSwitch
                checked={settings.learnUserStyle}
                onChange={(val) => onUpdateSettings('learnUserStyle', val)}
                ariaLabel="التعلم من أسلوب المستخدم"
              />
            </div>

            {/* Predictive Text Bar */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#007AFF">
                  <Sparkles className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الاقتراحات التنبؤية</span>
              </div>
              <IOSSwitch
                checked={settings.predictiveBar}
                onChange={(val) => onUpdateSettings('predictiveBar', val)}
                ariaLabel="الاقتراحات التنبؤية"
              />
            </div>

            {/* Swipe / Glide */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#5AC8FA">
                  <Waves className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الكتابة بالسحب (Swipe)</span>
              </div>
              <IOSSwitch
                checked={settings.swipeTyping}
                onChange={(val) => onUpdateSettings('swipeTyping', val)}
                ariaLabel="الكتابة بالسحب"
              />
            </div>

            {/* Voice Dictation */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#FF3B30">
                  <Mic className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الإملاء الصوتي</span>
              </div>
              <IOSSwitch
                checked={settings.voiceDictation}
                onChange={(val) => onUpdateSettings('voiceDictation', val)}
                ariaLabel="الإملاء الصوتي"
              />
            </div>

            {/* Clipboard History Toggle */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#FF9500">
                  <ClipboardList className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">سجل الحافظة (Clipboard)</span>
              </div>
              <IOSSwitch
                checked={settings.clipboardHistoryEnabled}
                onChange={(val) => onUpdateSettings('clipboardHistoryEnabled', val)}
                ariaLabel="سجل الحافظة"
              />
            </div>

            {/* Clipboard Management Subpage */}
            <button
              type="button"
              onClick={() => setSubPage('clipboard')}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <span className="pr-[41px] text-[16px] text-black dark:text-white">
                العناصر المحفوظة بالحافظة
              </span>
              <div className="flex items-center gap-1.5 text-[15px] text-[var(--ios-secondary-label)]">
                <span className="tabular-nums">{clipboardItems.length}</span>
                <ChevronLeft className="h-4 w-4" />
              </div>
            </button>

            {/* Text Shortcuts Subpage */}
            <button
              type="button"
              onClick={() => setSubPage('shortcuts')}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#5856D6">
                  <Keyboard className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الاختصارات النصية</span>
              </div>
              <div className="flex items-center gap-1.5 text-[15px] text-[var(--ios-secondary-label)]">
                <span className="tabular-nums">{shortcuts.length}</span>
                <ChevronLeft className="h-4 w-4" />
              </div>
            </button>

            {/* Key Click Sound */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#007AFF">
                  <Volume2 className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">أصوات نقر المفاتيح</span>
              </div>
              <IOSSwitch
                checked={settings.keyClickSounds}
                onChange={(val) => onUpdateSettings('keyClickSounds', val)}
                ariaLabel="أصوات نقر المفاتيح"
              />
            </div>

            {settings.keyClickSounds && (
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
                <span className="pr-[41px] text-[16px] text-black dark:text-white">
                  مستوى صوت المفاتيح
                </span>
                <IOSDropdown
                  value={settings.soundVolume}
                  options={soundVolumeOptions}
                  onChange={(val) => onUpdateSettings('soundVolume', val)}
                  ariaLabel="مستوى صوت المفاتيح"
                />
              </div>
            )}

            {/* Haptics */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#34C759">
                  <Vibrate className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">الاهتزاز اللمسي (Haptics)</span>
              </div>
              <IOSSwitch
                checked={settings.hapticFeedback}
                onChange={(val) => onUpdateSettings('hapticFeedback', val)}
                ariaLabel="الاهتزاز اللمسي"
              />
            </div>

            {/* Auto-Capitalization & Double Space Period */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <span className="pr-[41px] text-[16px] text-black dark:text-white">
                تكبير الحرف الأول تلقائياً (الإنجليزية)
              </span>
              <IOSSwitch
                checked={settings.autoCapitalization}
                onChange={(val) => onUpdateSettings('autoCapitalization', val)}
                ariaLabel="تكبير الحرف الأول تلقائياً"
              />
            </div>

            <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
              <span className="pr-[41px] text-[16px] text-black dark:text-white">
                اختصار النقطة "." بالضغط مرتين على المسافة
              </span>
              <IOSSwitch
                checked={settings.doubleSpacePeriod}
                onChange={(val) => onUpdateSettings('doubleSpacePeriod', val)}
                ariaLabel="اختصار النقطة بالمسافة المزدوجة"
              />
            </div>
          </div>
        </section>

        {/* SECTION 3: اللغات (Languages) */}
        <section aria-labelledby="section-languages">
          <h2
            id="section-languages"
            className="mb-2 px-4 text-[13px] font-medium text-[var(--ios-secondary-label)]"
          >
            اللغات
          </h2>
          <div className="rounded-[12px] bg-[var(--ios-card-bg)]">
            {/* Simultaneous Multilingual Mode */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#007AFF">
                  <Languages className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">
                  الكتابة بعدة لغات في وقت واحد
                </span>
              </div>
              <IOSSwitch
                checked={settings.simultaneousMultilingual}
                onChange={(val) => onUpdateSettings('simultaneousMultilingual', val)}
                ariaLabel="الكتابة بعدة لغات في وقت واحد"
              />
            </div>

            {/* Primary Language Dropdown */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#30B0C7">
                  <Globe className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">اللغة الأساسية</span>
              </div>
              <IOSDropdown
                value={settings.primaryLanguage}
                options={primaryLangOptions}
                onChange={(val) => onUpdateSettings('primaryLanguage', val)}
                ariaLabel="اللغة الأساسية"
              />
            </div>

            {/* Numeral Style */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <span className="pr-[41px] text-[16px] text-black dark:text-white">
                تنسيق الأرقام
              </span>
              <IOSDropdown
                value={settings.numeralStyle}
                options={numeralOptions}
                onChange={(val) => onUpdateSettings('numeralStyle', val)}
                ariaLabel="تنسيق الأرقام"
              />
            </div>

            {/* Active Languages Checklist */}
            <div className="px-4 pt-3 pb-1 text-[13px] text-[var(--ios-secondary-label)]">
              اللغات المفعّلة على الكيبورد
            </div>
            {(Object.keys(LANGUAGE_META) as LanguageCode[]).map((code, idx, arr) => {
              const active = settings.enabledLanguages.includes(code);
              const meta = LANGUAGE_META[code];
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleLanguage(code)}
                  className={`flex min-h-[46px] w-full items-center justify-between px-4 py-2 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                    idx < arr.length - 1 ? 'border-b border-[var(--ios-separator)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[16px] text-black dark:text-white">
                      {meta.nameAr}
                    </span>
                    <span className="text-[13px] text-[var(--ios-secondary-label)]">
                      {meta.nativeName}
                    </span>
                  </div>
                  {active && (
                    <Check className="h-5 w-5 text-[#007AFF] dark:text-[#0A84FF]" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-2 px-4 text-[12.5px] leading-relaxed text-[var(--ios-secondary-label)]">
            عند تفعيل الوضع متعدد اللغات، يتعرّف شريط الاقتراحات والتصحيح التلقائي على جميع اللغات المختارة معاً دون الحاجة للتبديل اليدوي المتكرر.
          </p>
        </section>

        {/* SECTION 4: الخصوصية (Privacy) */}
        <section aria-labelledby="section-privacy">
          <h2
            id="section-privacy"
            className="mb-2 px-4 text-[13px] font-medium text-[var(--ios-secondary-label)]"
          >
            الخصوصية
          </h2>
          <div className="rounded-[12px] bg-[var(--ios-card-bg)]">
            {/* On-Device Processing */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#34C759">
                  <Shield className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">
                  معالجة محلية بالكامل على الجهاز
                </span>
              </div>
              <IOSSwitch
                checked={settings.localProcessingOnly}
                onChange={(val) => onUpdateSettings('localProcessingOnly', val)}
                ariaLabel="معالجة محلية بالكامل"
              />
            </div>

            {/* Incognito Mode */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#636366">
                  <EyeOff className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">
                  وضع التصفح الخاص (إيقاف التعلّم مؤقتاً)
                </span>
              </div>
              <IOSSwitch
                checked={settings.incognitoMode}
                onChange={(val) => onUpdateSettings('incognitoMode', val)}
                ariaLabel="وضع التصفح الخاص"
              />
            </div>

            {/* Exclude Sensitive Fields */}
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#007AFF">
                  <Lock className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px] text-black dark:text-white">
                  حماية حقول كلمات المرور والحساسيات
                </span>
              </div>
              <IOSSwitch
                checked={settings.excludeSensitiveFields}
                onChange={(val) => onUpdateSettings('excludeSensitiveFields', val)}
                ariaLabel="حماية حقول كلمات المرور"
              />
            </div>

            {/* Manage Learned Dictionary */}
            <button
              type="button"
              onClick={() => setSubPage('learned')}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <span className="pr-[41px] text-[16px] text-black dark:text-white">
                إدارة القاموس المتعلّم
              </span>
              <div className="flex items-center gap-1.5 text-[15px] text-[var(--ios-secondary-label)]">
                <span className="tabular-nums">{learnedList.length} كلمة</span>
                <ChevronLeft className="h-4 w-4" />
              </div>
            </button>

            {/* Clear Clipboard */}
            <button
              type="button"
              onClick={onClearClipboard}
              disabled={clipboardItems.length === 0}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[var(--ios-separator)] px-4 py-2 text-right text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/5 disabled:opacity-40"
            >
              <div className="flex items-center gap-3">
                <IOSIconBadge color="#FF3B30">
                  <Trash2 className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px]">مسح سجل الحافظة الآن</span>
              </div>
              <span className="text-[14px] tabular-nums text-[var(--ios-secondary-label)]">
                {clipboardItems.length}
              </span>
            </button>

            {/* Reset All Settings */}
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[48px] w-full items-center gap-3 px-4 py-2 text-right text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/5"
              >
                <IOSIconBadge color="#8E8E93">
                  <RotateCcw className="h-4 w-4" />
                </IOSIconBadge>
                <span className="text-[16px]">إعادة تعيين جميع الإعدادات</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-[14px] font-medium text-[#FF3B30]">
                  تأكيد استعادة الإعدادات الافتراضية؟
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-black/5 px-3 py-1.5 text-[13px] font-medium text-black dark:bg-white/10 dark:text-white"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSettings();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-[#FF3B30] px-3 py-1.5 text-[13px] font-medium text-white"
                  >
                    نعم، استعادة
                  </button>
                </div>
              </div>
            )}
          </div>
          <p className="mt-2 px-4 text-[12.5px] leading-relaxed text-[var(--ios-secondary-label)]">
            تبقى جميع الكلمات المتعلّمة وبيانات الحافظة محفوظة محلياً داخل جهازك فقط ولا يتم إرسال أي ضغطات مفاتيح إلى خوادم خارجية.
          </p>
        </section>
      </div>
    </div>
  );
};
