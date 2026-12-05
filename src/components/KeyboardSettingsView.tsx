import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Eye,
  EyeOff,
  Film,
  Globe,
  Hand,
  Hash,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Layers,
  Lock,
  Mic,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Vibrate,
  Volume2,
  Waves,
  Wrench,
} from 'lucide-react';
import {
  ACCENT_COLORS,
  APP_VERSION,
  KEYBOARD_STYLES,
  KEYBOARD_THEMES,
  LANGUAGE_META,
} from '../data/dictionaries';
import {
  AccentColorId,
  ClipboardItem,
  CustomBgMedia,
  KeyboardHeightPreset,
  KeyboardSettings,
  KeyboardThemeId,
  LanguageCode,
  NumeralStyle,
  OneHandedMode,
  SoundVolume,
  TextShortcut,
} from '../types/keyboard';
import { playKeySound, triggerHapticFeedback, unlockAudioContext } from '../utils/soundHaptics';
import { DropdownOption, SettingsDropdown, SettingsIconBadge, ToggleSwitch } from './SettingsControls';

interface KeyboardSettingsViewProps {
  settings: KeyboardSettings;
  onUpdateSettings: <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => void;
  onResetSettings: () => void;
  shortcuts: TextShortcut[];
  onAddShortcut: (trigger: string, replacement: string) => void;
  onDeleteShortcut: (id: string) => void;
  clipboardItems: ClipboardItem[];
  onClearClipboard: () => void;
  onDeleteClipboardItem: (id: string) => void;
  onClearLearnedWords: () => void;
  customBgMedia: CustomBgMedia | null;
  onUploadCustomBg: (file: File) => Promise<void>;
  onClearCustomBg: () => Promise<void>;
  onOpenMobileKeyboard?: () => void;
}

type SettingsCategoryPage =
  | 'root'
  | 'appearance'
  | 'typing'
  | 'languages'
  | 'clipboard_shortcuts'
  | 'privacy'
  | 'troubleshoot';

export const KeyboardSettingsView: React.FC<KeyboardSettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  shortcuts,
  onAddShortcut,
  onDeleteShortcut,
  clipboardItems,
  onClearClipboard,
  onDeleteClipboardItem,
  onClearLearnedWords,
  customBgMedia,
  onUploadCustomBg,
  onClearCustomBg,
  onOpenMobileKeyboard,
}) => {
  const [page, setPage] = useState<SettingsCategoryPage>('root');
  const [newTrigger, setNewTrigger] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [diagStatus, setDiagStatus] = useState<string | null>(null);
  const [iconError, setIconError] = useState(false);
  const [bgUploadError, setBgUploadError] = useState<string | null>(null);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const customBgInputRef = useRef<HTMLInputElement>(null);

  const handleCustomBgFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBgUploadError(null);
    setIsUploadingBg(true);
    try {
      await onUploadCustomBg(file);
    } catch (err) {
      setBgUploadError(
        err instanceof Error ? err.message : 'تعذر تحميل الملف. جرّب ملف MP4 أو PNG أو GIF آخر.'
      );
    } finally {
      setIsUploadingBg(false);
    }
  };

  const currentStyleMeta =
    KEYBOARD_STYLES.find((s) => s.id === settings.keyboardStyle) || KEYBOARD_STYLES[0];
  const currentThemeMeta = KEYBOARD_THEMES[settings.themeId];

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
    { value: 'standard', label: 'قياسي (100%)' },
    { value: 'tall', label: 'مريح / كبير (112%)' },
  ];

  const oneHandedOptions: DropdownOption<OneHandedMode>[] = [
    { value: 'off', label: 'إيقاف (العرض الكامل)' },
    { value: 'right', label: 'اليد اليمنى' },
    { value: 'left', label: 'اليد اليسرى' },
  ];

  const soundVolumeOptions: DropdownOption<SoundVolume>[] = [
    { value: 'low', label: 'هادئ' },
    { value: 'medium', label: 'متوسط' },
    { value: 'high', label: 'واضح' },
  ];

  const primaryLangOptions: DropdownOption<LanguageCode>[] = settings.enabledLanguages.map(
    (code) => ({
      value: code,
      label: `${LANGUAGE_META[code].nameAr} (${LANGUAGE_META[code].nativeName})`,
    })
  );

  const numeralOptions: DropdownOption<NumeralStyle>[] = [
    { value: 'arabic', label: 'أرقام عربية (1 2 3)' },
    { value: 'indic', label: 'أرقام هندية (١ ٢ ٣)' },
  ];

  const toggleLanguage = (code: LanguageCode) => {
    const exists = settings.enabledLanguages.includes(code);
    if (exists) {
      if (settings.enabledLanguages.length <= 1) return;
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

  const SubHeader: React.FC<{
    title: string;
    backTo?: SettingsCategoryPage;
    rightAction?: React.ReactNode;
  }> = ({ title, backTo = 'root', rightAction }) => (
    <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--kb-separator)] bg-[#F2F2F7]/90 px-4 py-3 backdrop-blur-xl dark:bg-black/90">
      <button
        type="button"
        onClick={() => setPage(backTo)}
        className="flex min-h-[40px] items-center gap-0.5 text-[16px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
      >
        <ChevronLeft className="h-5 w-5 rotate-180" />
        <span>{backTo === 'root' ? 'الإعدادات' : 'رجوع'}</span>
      </button>
      <h2 className="truncate text-[17px] font-semibold text-black dark:text-white">{title}</h2>
      <div className="flex min-w-[64px] justify-end">{rightAction}</div>
    </div>
  );

  // SUB-PAGE 1: المظهر وأشكال الكيبورد (Appearance & Glass/Styles)
  if (page === 'appearance') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="المظهر والأشكال" />
        <div className="space-y-6 px-4 pt-5">
          {/* Keyboard Shape / Style Picker */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              شكل وتصميم الكيبورد
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {KEYBOARD_STYLES.map((styleMeta) => {
                const active = settings.keyboardStyle === styleMeta.id;
                const isGlass = styleMeta.id === 'glass';
                const isNeon = styleMeta.id === 'neon';
                const isMinimal = styleMeta.id === 'minimal';
                const isMech = styleMeta.id === 'mechanical';
                const isRounded = styleMeta.id === 'rounded';

                return (
                  <button
                    key={styleMeta.id}
                    type="button"
                    onClick={() => onUpdateSettings('keyboardStyle', styleMeta.id)}
                    className={`flex flex-col items-stretch rounded-[14px] bg-[var(--kb-card-bg)] p-2.5 text-right transition-all ${
                      active
                        ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
                        : 'border border-[var(--kb-separator)] hover:opacity-95'
                    }`}
                  >
                    {/* Visual Mini-Keyboard Preview */}
                    <div
                      className="mb-2 flex h-14 flex-col justify-center gap-1 overflow-hidden rounded-[9px] p-1.5"
                      style={{
                        background: isGlass
                          ? currentThemeMeta.glassGradient
                          : currentThemeMeta.backdrop,
                      }}
                    >
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((n) => (
                          <span
                            key={n}
                            className="h-3.5 flex-1"
                            style={{
                              borderRadius: isRounded ? '999px' : '4px',
                              backgroundColor: isGlass
                                ? 'rgba(255,255,255,0.28)'
                                : isMinimal
                                ? 'transparent'
                                : isNeon
                                ? '#111827'
                                : currentThemeMeta.keyBg,
                              border: isGlass
                                ? '1px solid rgba(255,255,255,0.55)'
                                : isNeon
                                ? `1px solid ${ACCENT_COLORS[settings.accentColor].hex}`
                                : 'none',
                              boxShadow: isMech
                                ? '0 3px 0 rgba(0,0,0,0.4)'
                                : isMinimal
                                ? 'none'
                                : currentThemeMeta.keyShadow,
                            }}
                          />
                        ))}
                      </div>
                      <div className="flex gap-1">
                        <span
                          className="h-3.5 w-4"
                          style={{
                            borderRadius: isRounded ? '999px' : '4px',
                            backgroundColor: isGlass
                              ? 'rgba(255,255,255,0.18)'
                              : currentThemeMeta.specialKeyBg,
                          }}
                        />
                        <span
                          className="h-3.5 flex-1"
                          style={{
                            borderRadius: isRounded ? '999px' : '4px',
                            backgroundColor: isGlass
                              ? 'rgba(255,255,255,0.28)'
                              : isNeon
                              ? '#111827'
                              : currentThemeMeta.keyBg,
                            border: isNeon
                              ? `1px solid ${ACCENT_COLORS[settings.accentColor].hex}`
                              : isGlass
                              ? '1px solid rgba(255,255,255,0.45)'
                              : 'none',
                          }}
                        />
                      </div>
                    </div>
                    <div className="text-[13.5px] font-semibold text-black dark:text-white">
                      {styleMeta.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--kb-secondary-label)]">
                      {styleMeta.descAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Glass Fine Controls (only shown or emphasized when Glass is active) */}
          {settings.keyboardStyle === 'glass' && (
            <section>
              <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
                تخصيص الزجاج الشفاف (Glass)
              </h3>
              <div className="rounded-[12px] bg-[var(--kb-card-bg)] px-4 py-3 space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[14px]">
                    <span>شفافية المفاتيح الزجاجية</span>
                    <span className="tabular-nums font-medium text-[#007AFF]">
                      {Math.round(settings.glassOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={45}
                    value={Math.round(settings.glassOpacity * 100)}
                    onChange={(e) => onUpdateSettings('glassOpacity', Number(e.target.value) / 100)}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[14px]">
                    <span>قوة الضبابية (Blur)</span>
                    <span className="tabular-nums font-medium text-[#007AFF]">
                      {settings.glassBlur}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={24}
                    value={settings.glassBlur}
                    onChange={(e) => onUpdateSettings('glassBlur', Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Custom Media Background (MP4 / PNG / GIF) */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              خلفية الكيبورد المخصصة (صورة / GIF / MP4)
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <input
                ref={customBgInputRef}
                type="file"
                accept="video/mp4,video/webm,image/png,image/jpeg,image/webp,image/gif,.mp4,.webm,.png,.jpg,.jpeg,.webp,.gif"
                onChange={handleCustomBgFileChange}
                className="hidden"
              />
              <div className="flex min-h-[54px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <ImageIcon className="h-4 w-4" />
                  </SettingsIconBadge>
                  <div>
                    <div className="text-[15.5px] font-medium text-black dark:text-white">
                      رفع صورة أو GIF أو فيديو MP4
                    </div>
                    <div className="text-[12px] text-[var(--kb-secondary-label)]">
                      تظهر كخلفية حية داخل الكيبورد فقط
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUploadingBg}
                  onClick={() => customBgInputRef.current?.click()}
                  className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[#007AFF] px-3 py-1.5 text-[13.5px] font-medium text-white transition-opacity active:opacity-80 disabled:opacity-50 dark:bg-[#0A84FF]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isUploadingBg ? 'جاري الحفظ...' : customBgMedia ? 'تغيير' : 'اختيار ملف'}</span>
                </button>
              </div>

              {bgUploadError && (
                <div className="border-b border-[var(--kb-separator)] bg-[#FF3B30]/10 px-4 py-2.5 text-[13px] text-[#FF3B30]">
                  {bgUploadError}
                </div>
              )}

              {customBgMedia && (
                <>
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-[8px] border border-black/10 bg-black/10 dark:border-white/15">
                        {customBgMedia.kind === 'video' ? (
                          <video
                            src={customBgMedia.url}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={customBgMedia.url}
                            alt="معاينة الخلفية المخصصة"
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded bg-black/60 text-white">
                          {customBgMedia.kind === 'video' ? (
                            <Film className="h-2.5 w-2.5" />
                          ) : (
                            <ImageIcon className="h-2.5 w-2.5" />
                          )}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-medium text-black dark:text-white">
                          {customBgMedia.fileName}
                        </div>
                        <div className="text-[12px] text-[var(--kb-secondary-label)]">
                          {customBgMedia.kind === 'video' ? 'خلفية فيديو متحركة' : 'خلفية صورة / GIF'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onClearCustomBg()}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FF3B30] hover:bg-[#FF3B30]/10"
                      aria-label="إزالة الخلفية المخصصة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                    <span className="text-[15.5px]">تفعيل الخلفية المخصصة</span>
                    <ToggleSwitch
                      checked={settings.customBgEnabled}
                      onChange={(val) => onUpdateSettings('customBgEnabled', val)}
                      ariaLabel="تفعيل الخلفية المخصصة"
                    />
                  </div>

                  <div className="border-b border-[var(--kb-separator)] px-4 py-3">
                    <div className="mb-1.5 flex items-center justify-between text-[14px]">
                      <span>تعتيم الخلفية لوضوح الأحرف</span>
                      <span className="tabular-nums font-medium text-[#007AFF]">
                        {Math.round(settings.customBgDim * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={75}
                      step={1}
                      value={Math.round(settings.customBgDim * 100)}
                      onChange={(e) => onUpdateSettings('customBgDim', Number(e.target.value) / 100)}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                    />
                  </div>

                  <div className="px-4 py-3">
                    <div className="mb-1.5 flex items-center justify-between text-[14px]">
                      <span>شفافية المفاتيح فوق الخلفية</span>
                      <span className="tabular-nums font-medium text-[#007AFF]">
                        {Math.round(settings.customBgKeyAlpha * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={25}
                      max={90}
                      step={1}
                      value={Math.round(settings.customBgKeyAlpha * 100)}
                      onChange={(e) =>
                        onUpdateSettings('customBgKeyAlpha', Number(e.target.value) / 100)
                      }
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Colors & Geometry */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              ألوان الكيبورد والزوايا
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#5856D6">
                    <Palette className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">لون الكيبورد</span>
                </div>
                <SettingsDropdown
                  value={settings.themeId}
                  options={themeOptions}
                  onChange={(val) => onUpdateSettings('themeId', val)}
                  ariaLabel="اختيار لون الكيبورد"
                />
              </div>

              <div className="border-b border-[var(--kb-separator)] px-4 py-3">
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {Object.values(KEYBOARD_THEMES).map((theme) => {
                    const active = settings.themeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => onUpdateSettings('themeId', theme.id)}
                        title={theme.nameAr}
                        className={`flex flex-col items-center gap-1 rounded-xl p-1 transition-all ${
                          active
                            ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]'
                            : 'hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <div
                          className="h-7 w-full rounded-lg border border-black/10 dark:border-white/15"
                          style={{ background: theme.backdrop }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF2D55">
                    <Sparkles className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">لون التمييز</span>
                </div>
                <SettingsDropdown
                  value={settings.accentColor}
                  options={accentOptions}
                  onChange={(val) => onUpdateSettings('accentColor', val)}
                  ariaLabel="لون التمييز"
                />
              </div>

              <div className="px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between text-[14px]">
                  <span>استدارة زوايا المفاتيح</span>
                  <span className="tabular-nums font-medium text-black dark:text-white">
                    {settings.keyRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={settings.keyRadius}
                  onChange={(e) => onUpdateSettings('keyRadius', Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E5E5EA] accent-[#007AFF] dark:bg-[#3A3A3C]"
                />
              </div>
            </div>
          </section>

          {/* Independent App Appearance Mode */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              مظهر شاشة التطبيق والدردشة
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#1C1C1E">
                    <Moon className="h-4 w-4" />
                  </SettingsIconBadge>
                  <div>
                    <div className="text-[16px]">الوضع الداكن للتطبيق</div>
                    <div className="text-[12px] text-[var(--kb-secondary-label)]">
                      منفصل تماماً عن ألوان الكيبورد
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.appColorMode === 'dark'}
                  onChange={(val) => onUpdateSettings('appColorMode', val ? 'dark' : 'light')}
                  ariaLabel="الوضع الداكن للتطبيق"
                />
              </div>
            </div>
          </section>

          {/* Size & Ergonomics */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              الحجم والتخطيط
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <SlidersHorizontal className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">حجم الكيبورد</span>
                </div>
                <SettingsDropdown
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

              <div className="border-b border-[var(--kb-separator)] px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between text-[13px] text-[var(--kb-secondary-label)]">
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
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#30B0C7">
                    <Hand className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">الكتابة بيد واحدة</span>
                </div>
                <SettingsDropdown
                  value={settings.oneHandedMode}
                  options={oneHandedOptions}
                  onChange={(val) => onUpdateSettings('oneHandedMode', val)}
                  ariaLabel="وضع اليد الواحدة"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF9500">
                    <Eye className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">معاينة الأحرف عند الضغط</span>
                </div>
                <ToggleSwitch
                  checked={settings.keyPopupPreview}
                  onChange={(val) => onUpdateSettings('keyPopupPreview', val)}
                  ariaLabel="معاينة الأحرف عند الضغط"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#8E8E93">
                    <Hash className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">صف الأرقام الدائم</span>
                </div>
                <ToggleSwitch
                  checked={settings.showNumberRow}
                  onChange={(val) => onUpdateSettings('showNumberRow', val)}
                  ariaLabel="صف الأرقام الدائم"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // SUB-PAGE 2: إعدادات الكتابة والذكاء (Typing)
  if (page === 'typing') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="إعدادات الكتابة" />
        <div className="space-y-6 px-4 pt-5">
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              الذكاء والتنبؤ
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#34C759">
                    <Type className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">التصحيح التلقائي الذكي</span>
                </div>
                <ToggleSwitch
                  checked={settings.smartAutocorrect}
                  onChange={(val) => onUpdateSettings('smartAutocorrect', val)}
                  ariaLabel="التصحيح التلقائي الذكي"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#AF52DE">
                    <BookOpen className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">التعلّم من أسلوب المستخدم</span>
                </div>
                <ToggleSwitch
                  checked={settings.learnUserStyle}
                  onChange={(val) => onUpdateSettings('learnUserStyle', val)}
                  ariaLabel="التعلّم من أسلوب المستخدم"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Sparkles className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">شريط الاقتراحات التنبؤية</span>
                </div>
                <ToggleSwitch
                  checked={settings.predictiveBar}
                  onChange={(val) => onUpdateSettings('predictiveBar', val)}
                  ariaLabel="الاقتراحات التنبؤية"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#5AC8FA">
                    <Waves className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">الكتابة بالسحب (Swipe / Glide)</span>
                </div>
                <ToggleSwitch
                  checked={settings.swipeTyping}
                  onChange={(val) => onUpdateSettings('swipeTyping', val)}
                  ariaLabel="الكتابة بالسحب"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF3B30">
                    <Mic className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">الإملاء الصوتي</span>
                </div>
                <ToggleSwitch
                  checked={settings.voiceDictation}
                  onChange={(val) => onUpdateSettings('voiceDictation', val)}
                  ariaLabel="الإملاء الصوتي"
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              الأصوات والاهتزاز والمساعدات
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Volume2 className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">أصوات نقر المفاتيح</span>
                </div>
                <ToggleSwitch
                  checked={settings.keyClickSounds}
                  onChange={(val) => onUpdateSettings('keyClickSounds', val)}
                  ariaLabel="أصوات نقر المفاتيح"
                />
              </div>

              {settings.keyClickSounds && (
                <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                  <span className="pr-[42px] text-[16px]">مستوى صوت المفاتيح</span>
                  <SettingsDropdown
                    value={settings.soundVolume}
                    options={soundVolumeOptions}
                    onChange={(val) => onUpdateSettings('soundVolume', val)}
                    ariaLabel="مستوى صوت المفاتيح"
                  />
                </div>
              )}

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#34C759">
                    <Vibrate className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">الاهتزاز اللمسي (Haptics)</span>
                </div>
                <ToggleSwitch
                  checked={settings.hapticFeedback}
                  onChange={(val) => onUpdateSettings('hapticFeedback', val)}
                  ariaLabel="الاهتزاز اللمسي"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <span className="pr-[42px] text-[16px]">تكبير الحرف الأول تلقائياً</span>
                <ToggleSwitch
                  checked={settings.autoCapitalization}
                  onChange={(val) => onUpdateSettings('autoCapitalization', val)}
                  ariaLabel="تكبير الحرف الأول"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <span className="pr-[42px] text-[16px]">نقطة "." بالضغط مرتين على المسافة</span>
                <ToggleSwitch
                  checked={settings.doubleSpacePeriod}
                  onChange={(val) => onUpdateSettings('doubleSpacePeriod', val)}
                  ariaLabel="نقطة المسافة المزدوجة"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // SUB-PAGE 3: اللغات والتخطيطات (العربية والإنجليزية)
  if (page === 'languages') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="اللغات والتخطيطات" />
        <div className="space-y-6 px-4 pt-5">
          <section>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Languages className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">الكتابة بعدة لغات معاً</span>
                </div>
                <ToggleSwitch
                  checked={settings.simultaneousMultilingual}
                  onChange={(val) => onUpdateSettings('simultaneousMultilingual', val)}
                  ariaLabel="الكتابة بعدة لغات في وقت واحد"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#30B0C7">
                    <Globe className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">اللغة الأساسية عند الفتح</span>
                </div>
                <SettingsDropdown
                  value={settings.primaryLanguage}
                  options={primaryLangOptions}
                  onChange={(val) => onUpdateSettings('primaryLanguage', val)}
                  ariaLabel="اللغة الأساسية"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <span className="pr-[42px] text-[16px]">تنسيق الأرقام</span>
                <SettingsDropdown
                  value={settings.numeralStyle}
                  options={numeralOptions}
                  onChange={(val) => onUpdateSettings('numeralStyle', val)}
                  ariaLabel="تنسيق الأرقام"
                />
              </div>
            </div>
            <p className="mt-2 px-4 text-[12.5px] leading-relaxed text-[var(--kb-secondary-label)]">
              يتعرّف الكيبورد على جميع اللغات المفعّلة في الوقت نفسه عند الكتابة أو السحب، ويمكنك التبديل بين تخطيطاتها عبر زر الكرة الأرضية.
            </p>
          </section>

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              اللغات المتاحة ({settings.enabledLanguages.length} من {Object.keys(LANGUAGE_META).length} مفعّلة)
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              {(Object.keys(LANGUAGE_META) as LanguageCode[]).map((code, idx, arr) => {
                const active = settings.enabledLanguages.includes(code);
                const meta = LANGUAGE_META[code];
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleLanguage(code)}
                    className={`flex min-h-[48px] w-full items-center justify-between px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                      idx < arr.length - 1 ? 'border-b border-[var(--kb-separator)]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[16px] font-medium text-black dark:text-white">
                        {meta.nameAr}
                      </span>
                      <span className="text-[13px] text-[var(--kb-secondary-label)]">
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
          </section>
        </div>
      </div>
    );
  }

  // SUB-PAGE 4: الحافظة والاختصارات النصية
  if (page === 'clipboard_shortcuts') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="الحافظة والاختصارات" />
        <div className="space-y-6 px-4 pt-5">
          {/* Clipboard Section */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              الحافظة الذكية
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF9500">
                    <ClipboardList className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">حفظ سجل الحافظة</span>
                </div>
                <ToggleSwitch
                  checked={settings.clipboardHistoryEnabled}
                  onChange={(val) => onUpdateSettings('clipboardHistoryEnabled', val)}
                  ariaLabel="حفظ سجل الحافظة"
                />
              </div>

              {clipboardItems.length === 0 ? (
                <div className="px-4 py-5 text-center text-[14px] text-[var(--kb-secondary-label)]">
                  لا توجد عناصر منسوخة حالياً.
                </div>
              ) : (
                clipboardItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 ${
                      idx < clipboardItems.length - 1 ? 'border-b border-[var(--kb-separator)]' : ''
                    }`}
                  >
                    <p className="min-w-0 flex-1 truncate text-[14.5px]">{item.text}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteClipboardItem(item.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8E8E93] hover:text-[#FF3B30]"
                      aria-label="حذف"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}

              {clipboardItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearClipboard}
                  className="flex min-h-[44px] w-full items-center justify-center border-t border-[var(--kb-separator)] text-[15px] font-medium text-[#FF3B30]"
                >
                  إفراغ الحافظة بالكامل
                </button>
              )}
            </div>
          </section>

          {/* Add Shortcut */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              إضافة اختصار نصي جديد
            </h3>
            <form onSubmit={handleShortcutSubmit} className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px]">العبارة الكاملة</label>
                <input
                  type="text"
                  value={newReplacement}
                  onChange={(e) => setNewReplacement(e.target.value)}
                  placeholder="مثال: السلام عليكم ورحمة الله"
                  className="flex-1 bg-transparent text-left text-[15px] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px]">الاختصار</label>
                <input
                  type="text"
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value)}
                  placeholder="مثال: سل"
                  className="flex-1 bg-transparent text-left text-[15px] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!newTrigger.trim() || !newReplacement.trim()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-[16px] font-medium text-[#007AFF] disabled:opacity-40 dark:text-[#0A84FF]"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة الاختصار</span>
              </button>
            </form>
          </section>

          {/* Saved Shortcuts */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              الاختصارات المحفوظة ({shortcuts.length})
            </h3>
            <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
              {shortcuts.length === 0 ? (
                <div className="px-4 py-6 text-center text-[14px] text-[var(--kb-secondary-label)]">
                  لا توجد اختصارات محفوظة.
                </div>
              ) : (
                shortcuts.map((sc, idx) => (
                  <div
                    key={sc.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      idx < shortcuts.length - 1 ? 'border-b border-[var(--kb-separator)]' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-medium">{sc.trigger}</div>
                      <div className="truncate text-[13px] text-[var(--kb-secondary-label)]">
                        {sc.replacement}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteShortcut(sc.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#FF3B30] hover:bg-[#FF3B30]/10"
                      aria-label={`حذف ${sc.trigger}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // SUB-PAGE 5: الخصوصية والأمان
  if (page === 'privacy') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="الخصوصية والأمان" />
        <div className="space-y-6 px-4 pt-5">
          <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#34C759">
                  <Shield className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">معالجة محلية على الجهاز فقط</span>
              </div>
              <ToggleSwitch
                checked={settings.localProcessingOnly}
                onChange={(val) => onUpdateSettings('localProcessingOnly', val)}
                ariaLabel="معالجة محلية"
              />
            </div>

            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#636366">
                  <EyeOff className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">وضع التصفح الخاص (إيقاف التعلّم)</span>
              </div>
              <ToggleSwitch
                checked={settings.incognitoMode}
                onChange={(val) => onUpdateSettings('incognitoMode', val)}
                ariaLabel="وضع التصفح الخاص"
              />
            </div>

            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#007AFF">
                  <Lock className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">حماية حقول كلمات المرور</span>
              </div>
              <ToggleSwitch
                checked={settings.excludeSensitiveFields}
                onChange={(val) => onUpdateSettings('excludeSensitiveFields', val)}
                ariaLabel="حماية حقول كلمات المرور"
              />
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[48px] w-full items-center gap-3 px-4 py-2 text-right text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/5"
              >
                <SettingsIconBadge color="#8E8E93">
                  <RotateCcw className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">استعادة الإعدادات الافتراضية</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-[14px] font-medium text-[#FF3B30]">
                  تأكيد الاستعادة؟
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-black/5 px-3 py-1.5 text-[13px] font-medium dark:bg-white/10"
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
                    استعادة
                  </button>
                </div>
              </div>
            )}
          </div>
          <p className="px-4 text-[12.5px] leading-relaxed text-[var(--kb-secondary-label)]">
            تبقى جميع بيانات الكتابة وسجل الحافظة مخزنة محلياً على جهازك فقط.
          </p>
        </div>
      </div>
    );
  }

  // SUB-PAGE 7: حل المشاكل والتشخيص (Troubleshooting)
  if (page === 'troubleshoot') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title="حل المشاكل والتشخيص" />
        <div className="space-y-6 px-4 pt-5">
          {diagStatus && (
            <div className="flex items-center gap-2.5 rounded-[12px] bg-[#34C759]/12 px-4 py-3 text-[14px] font-medium text-[#248A3D] dark:text-[#30D158]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{diagStatus}</span>
            </div>
          )}

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              أدوات الإصلاح السريع
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <button
                type="button"
                onClick={() => {
                  const ok = unlockAudioContext();
                  onUpdateSettings('keyClickSounds', true);
                  playKeySound(true, settings.soundVolume, 'char');
                  triggerHapticFeedback(true, 'medium');
                  setDiagStatus(
                    ok
                      ? 'تم تفعيل محرك الصوت والاهتزاز بنجاح.'
                      : 'المتصفح لا يدعم Web Audio، تحقق من إعدادات الصوت.'
                  );
                }}
                className="flex min-h-[50px] w-full items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5 text-right hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">إصلاح واختبار الصوت والاهتزاز</div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    يفك حظر الصوت التلقائي ويصدر نغمة اختبار
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">اختبار</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearLearnedWords();
                  onUpdateSettings('smartAutocorrect', true);
                  setDiagStatus('تمت إعادة معايرة قاموس التصحيح التلقائي وإزالة الكلمات الخاطئة.');
                }}
                className="flex min-h-[50px] w-full items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5 text-right hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">إصلاح التصحيح التلقائي الخاطئ</div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    ينظف الكلمات المحفوظة ويعيد ضبط دقة الاقتراحات
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">إصلاح</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateSettings('oneHandedMode', 'off');
                  onUpdateSettings('customHeightScale', 1.0);
                  onUpdateSettings('heightPreset', 'standard');
                  setDiagStatus('تمت إعادة حجم الكيبورد وموضعه للوضع القياسي الكامل.');
                }}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-right hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">إصلاح انزياح أو صغر الكيبورد</div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    يعيد الكيبورد للعرض الكامل والارتفاع الطبيعي 100%
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">ضبط</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ROOT SETTINGS CATEGORY MENU
  return (
    <div className="flex flex-col pb-12">
      <header className="sticky top-0 z-20 border-b border-[var(--kb-separator)] bg-[#F2F2F7]/90 px-4 pt-4 pb-3 backdrop-blur-xl dark:bg-black/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {!iconError ? (
              <img
                src="/src/assets/images/open_keybord_logo_1796469307434.jpg"
                alt="شعار Open-Keybord"
                referrerPolicy="no-referrer"
                onError={() => setIconError(true)}
                className="h-12 w-12 shrink-0 rounded-[14px] object-cover shadow-xs ring-1 ring-black/10 dark:ring-white/15"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#007AFF] text-white shadow-xs">
                <Keyboard className="h-6 w-6" />
              </div>
            )}
            <div dir="ltr" className="flex items-baseline gap-2">
              <h1 className="text-left text-[24px] font-bold tracking-tight text-black dark:text-white sm:text-[28px]">
                Open-Keybord
              </h1>
              <span className="text-[14px] font-semibold tabular-nums text-[var(--kb-secondary-label)]">
                {APP_VERSION}
              </span>
            </div>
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

      <div className="space-y-6 px-4 pt-5">
        {/* Category Group 1: المظهر واللغات */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            التخصيص واللغات
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('appearance')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#5856D6">
                  <Layers className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    المظهر وأشكال الكيبورد
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {currentStyleMeta.nameAr} · {currentThemeMeta.nameAr}
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>

            <button
              type="button"
              onClick={() => setPage('languages')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#007AFF">
                  <Globe className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    اللغات والتخطيطات
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)] tabular-nums">
                    مفعّل {settings.enabledLanguages.length === 1 ? 'لغة واحدة' : 'لغتين'} · الأساسية {LANGUAGE_META[settings.primaryLanguage]?.nameAr || 'العربية'}
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>
          </div>
        </section>

        {/* Category Group 2: الكتابة والحافظة */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            الكتابة والإنتاجية
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('typing')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#34C759">
                  <Type className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    الكتابة والتصحيح الذكي
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    التصحيح التلقائي، السحب، الإملاء، الصوت والاهتزاز
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>

            <button
              type="button"
              onClick={() => setPage('clipboard_shortcuts')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#FF9500">
                  <ClipboardList className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    الحافظة والاختصارات النصية
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)] tabular-nums">
                    {clipboardItems.length} بالحافظة · {shortcuts.length} اختصار نصي
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>
          </div>
        </section>

        {/* Category Group 3: الخصوصية وحل المشاكل */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            الأمان والدعم
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('privacy')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#636366">
                  <Shield className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    الخصوصية والأمان
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {settings.incognitoMode ? 'وضع التصفح الخاص نشط' : 'التحكم بالبيانات والخصوصية'}
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>

            <button
              type="button"
              onClick={() => setPage('troubleshoot')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#FF3B30">
                  <Wrench className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    حل المشاكل والتشخيص
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    فحص الصوت، الميكروفون، وإصلاح الأخطاء
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#8E8E93]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
