import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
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
  KeyboardStyleId,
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
  onSwitchLanguage: (lang: LanguageCode) => void;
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

const STYLE_EN_META: Record<KeyboardStyleId, { name: string; desc: string }> = {
  classic: { name: 'Classic Native', desc: 'Crisp keys with subtle bottom bevel' },
  glass: { name: 'Frosted Glass', desc: 'Translucent glass keys with frosted glow' },
  minimal: { name: 'Minimalist', desc: 'Clean floating letters with borderless feel' },
  mechanical: { name: 'Mechanical 3D', desc: 'Deep tactile keys with crisp press depth' },
  neon: { name: 'Neon Glow', desc: 'Accent-lit border around every key' },
  rounded: { name: 'Soft Rounded', desc: 'Smooth pill-like keys with comfy spacing' },
};

const THEME_EN_NAMES: Record<KeyboardThemeId, string> = {
  'classic-light': 'Classic Light',
  'classic-dark': 'Classic Dark',
  'midnight-blue': 'Midnight Blue',
  'sage-mint': 'Sage Mint',
  'warm-sand': 'Warm Sand',
  'plum-nocturne': 'Plum Nocturne',
  'aurora-ocean': 'Aurora Ocean',
  'obsidian-carbon': 'Obsidian Carbon',
};

const ACCENT_EN_NAMES: Record<AccentColorId, string> = {
  blue: 'Ocean Blue',
  indigo: 'Royal Indigo',
  emerald: 'Emerald Green',
  rose: 'Rose Red',
  amber: 'Warm Amber',
  cyan: 'Sky Cyan',
};

export const KeyboardSettingsView: React.FC<KeyboardSettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onSwitchLanguage,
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
  const isEn = settings.appLanguage === 'en';
  const t = (ar: string, en: string) => (isEn ? en : ar);

  const [page, setPage] = useState<SettingsCategoryPage>('root');
  const [newTrigger, setNewTrigger] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [diagStatus, setDiagStatus] = useState<string | null>(null);
  const [iconError, setIconError] = useState(false);
  const [bgUploadError, setBgUploadError] = useState<string | null>(null);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const customBgInputRef = useRef<HTMLInputElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [langMenuOpen]);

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
        err instanceof Error
          ? err.message
          : t(
              'تعذر تحميل الملف. جرّب ملف MP4 أو PNG أو GIF آخر.',
              'Failed to load file. Try another MP4, PNG, or GIF file.'
            )
      );
    } finally {
      setIsUploadingBg(false);
    }
  };

  const currentStyleMeta =
    KEYBOARD_STYLES.find((s) => s.id === settings.keyboardStyle) || KEYBOARD_STYLES[0];
  const currentThemeMeta = KEYBOARD_THEMES[settings.themeId];

  const themeOptions: DropdownOption<KeyboardThemeId>[] = Object.values(KEYBOARD_THEMES).map(
    (item) => ({
      value: item.id,
      label: isEn ? THEME_EN_NAMES[item.id] : item.nameAr,
      swatch: item.backdrop,
    })
  );

  const accentOptions: DropdownOption<AccentColorId>[] = Object.entries(ACCENT_COLORS).map(
    ([id, info]) => ({
      value: id as AccentColorId,
      label: isEn ? ACCENT_EN_NAMES[id as AccentColorId] : info.nameAr,
      swatch: info.hex,
    })
  );

  const heightOptions: DropdownOption<KeyboardHeightPreset>[] = [
    { value: 'compact', label: t('مضغوط (90%)', 'Compact (90%)') },
    { value: 'standard', label: t('قياسي (100%)', 'Standard (100%)') },
    { value: 'tall', label: t('مريح / كبير (112%)', 'Tall / Comfort (112%)') },
  ];

  const oneHandedOptions: DropdownOption<OneHandedMode>[] = [
    { value: 'off', label: t('إيقاف (العرض الكامل)', 'Off (Full Width)') },
    { value: 'right', label: t('اليد اليمنى', 'Right-Handed') },
    { value: 'left', label: t('اليد اليسرى', 'Left-Handed') },
  ];

  const soundVolumeOptions: DropdownOption<SoundVolume>[] = [
    { value: 'low', label: t('هادئ', 'Soft') },
    { value: 'medium', label: t('متوسط', 'Medium') },
    { value: 'high', label: t('واضح', 'Loud') },
  ];

  const primaryLangOptions: DropdownOption<LanguageCode>[] = settings.enabledLanguages.map(
    (code) => ({
      value: code,
      label: isEn
        ? `${code === 'ar' ? 'Arabic' : 'English'} (${LANGUAGE_META[code].nativeName})`
        : `${LANGUAGE_META[code].nameAr} (${LANGUAGE_META[code].nativeName})`,
    })
  );

  const numeralOptions: DropdownOption<NumeralStyle>[] = [
    { value: 'arabic', label: t('أرقام عربية (1 2 3)', 'Arabic Numerals (1 2 3)') },
    { value: 'indic', label: t('أرقام هندية (١ ٢ ٣)', 'Eastern Indic (١ ٢ ٣)') },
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
        <ChevronLeft className={`h-5 w-5 ${isEn ? '' : 'rotate-180'}`} />
        <span>{backTo === 'root' ? t('الإعدادات', 'Settings') : t('رجوع', 'Back')}</span>
      </button>
      <h2 className="truncate text-[17px] font-semibold text-black dark:text-white">{title}</h2>
      <div className="flex min-w-[64px] justify-end">{rightAction}</div>
    </div>
  );

  // SUB-PAGE 1: المظهر وأشكال الكيبورد (Appearance & Glass/Styles)
  if (page === 'appearance') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title={t('المظهر والأشكال', 'Appearance & Styles')} />
        <div className="space-y-6 px-4 pt-5">
          {/* Keyboard Shape / Style Picker */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('شكل وتصميم الكيبورد', 'Keyboard Style & Layout')}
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
                    className={`flex flex-col items-stretch rounded-[14px] bg-[var(--kb-card-bg)] p-2.5 text-start transition-all ${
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
                      {isEn ? STYLE_EN_META[styleMeta.id].name : styleMeta.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--kb-secondary-label)]">
                      {isEn ? STYLE_EN_META[styleMeta.id].desc : styleMeta.descAr}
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
                {t('تخصيص الزجاج الشفاف (Glass)', 'Frosted Glass Customization')}
              </h3>
              <div className="rounded-[12px] bg-[var(--kb-card-bg)] px-4 py-3 space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[14px]">
                    <span>{t('شفافية المفاتيح الزجاجية', 'Glass Key Opacity')}</span>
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
                    <span>{t('قوة الضبابية (Blur)', 'Glass Blur Intensity')}</span>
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
              {t('خلفية الكيبورد المخصصة (صورة / GIF / MP4)', 'Custom Keyboard Background (Image / GIF / MP4)')}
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
                      {t('رفع صورة أو GIF أو فيديو MP4', 'Upload Image, GIF, or MP4 Video')}
                    </div>
                    <div className="text-[12px] text-[var(--kb-secondary-label)]">
                      {t('تظهر كخلفية حية داخل الكيبورد فقط', 'Applies only inside the keyboard')}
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
                  <span>
                    {isUploadingBg
                      ? t('جاري الحفظ...', 'Saving...')
                      : customBgMedia
                      ? t('تغيير', 'Change')
                      : t('اختيار ملف', 'Choose File')}
                  </span>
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
                          {customBgMedia.kind === 'video'
                            ? t('خلفية فيديو متحركة', 'Animated video background')
                            : t('خلفية صورة / GIF', 'Image / GIF background')}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onClearCustomBg()}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FF3B30] hover:bg-[#FF3B30]/10"
                      aria-label={t('إزالة الخلفية المخصصة', 'Remove custom background')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                    <span className="text-[15.5px]">
                      {t('تفعيل الخلفية المخصصة', 'Enable Custom Background')}
                    </span>
                    <ToggleSwitch
                      checked={settings.customBgEnabled}
                      onChange={(val) => onUpdateSettings('customBgEnabled', val)}
                      ariaLabel={t('تفعيل الخلفية المخصصة', 'Enable custom background')}
                    />
                  </div>

                  <div className="border-b border-[var(--kb-separator)] px-4 py-3">
                    <div className="mb-1.5 flex items-center justify-between text-[14px]">
                      <span>{t('تعتيم الخلفية لوضوح الأحرف', 'Background Dimming')}</span>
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
                      <span>{t('شفافية المفاتيح فوق الخلفية', 'Key Opacity')}</span>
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
              {t('ألوان الكيبورد والزوايا', 'Keyboard Colors & Corners')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#5856D6">
                    <Palette className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('لون الكيبورد', 'Keyboard Color')}</span>
                </div>
                <SettingsDropdown
                  value={settings.themeId}
                  options={themeOptions}
                  onChange={(val) => onUpdateSettings('themeId', val)}
                  ariaLabel={t('اختيار لون الكيبورد', 'Select keyboard color')}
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
                        title={isEn ? THEME_EN_NAMES[theme.id] : theme.nameAr}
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
                  <span className="text-[16px]">{t('لون التمييز', 'Accent Color')}</span>
                </div>
                <SettingsDropdown
                  value={settings.accentColor}
                  options={accentOptions}
                  onChange={(val) => onUpdateSettings('accentColor', val)}
                  ariaLabel={t('لون التمييز', 'Accent Color')}
                />
              </div>

              <div className="px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between text-[14px]">
                  <span>{t('استدارة زوايا المفاتيح', 'Key Corner Radius')}</span>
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
              {t('مظهر شاشة التطبيق والدردشة', 'App & Chat Screen Appearance')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#1C1C1E">
                    <Moon className="h-4 w-4" />
                  </SettingsIconBadge>
                  <div>
                    <div className="text-[16px]">{t('الوضع الداكن للتطبيق', 'App Dark Mode')}</div>
                    <div className="text-[12px] text-[var(--kb-secondary-label)]">
                      {t('منفصل تماماً عن ألوان الكيبورد', 'Independent from keyboard colors')}
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.appColorMode === 'dark'}
                  onChange={(val) => onUpdateSettings('appColorMode', val ? 'dark' : 'light')}
                  ariaLabel={t('الوضع الداكن للتطبيق', 'App Dark Mode')}
                />
              </div>
            </div>
          </section>

          {/* Size & Ergonomics */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('الحجم والتخطيط', 'Size & Ergonomics')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <SlidersHorizontal className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('حجم الكيبورد', 'Keyboard Size')}</span>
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
                  ariaLabel={t('حجم الكيبورد', 'Keyboard Size')}
                />
              </div>

              <div className="border-b border-[var(--kb-separator)] px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between text-[13px] text-[var(--kb-secondary-label)]">
                  <span>{t('ضبط الارتفاع الدقيق', 'Fine Height Scale')}</span>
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
                  <span className="text-[16px]">{t('الكتابة بيد واحدة', 'One-Handed Mode')}</span>
                </div>
                <SettingsDropdown
                  value={settings.oneHandedMode}
                  options={oneHandedOptions}
                  onChange={(val) => onUpdateSettings('oneHandedMode', val)}
                  ariaLabel={t('وضع اليد الواحدة', 'One-Handed Mode')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF9500">
                    <Eye className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('معاينة الأحرف عند الضغط', 'Key Popup Preview')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.keyPopupPreview}
                  onChange={(val) => onUpdateSettings('keyPopupPreview', val)}
                  ariaLabel={t('معاينة الأحرف عند الضغط', 'Key Popup Preview')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#8E8E93">
                    <Hash className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('صف الأرقام الدائم', 'Persistent Number Row')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.showNumberRow}
                  onChange={(val) => onUpdateSettings('showNumberRow', val)}
                  ariaLabel={t('صف الأرقام الدائم', 'Persistent Number Row')}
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
        <SubHeader title={t('إعدادات الكتابة', 'Typing Settings')} />
        <div className="space-y-6 px-4 pt-5">
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('الذكاء والتنبؤ', 'Intelligence & Predictions')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#34C759">
                    <Type className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('التصحيح التلقائي الذكي', 'Smart Autocorrect')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.smartAutocorrect}
                  onChange={(val) => onUpdateSettings('smartAutocorrect', val)}
                  ariaLabel={t('التصحيح التلقائي الذكي', 'Smart Autocorrect')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#AF52DE">
                    <BookOpen className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('التعلّم من أسلوب المستخدم', 'Adaptive Style Learning')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.learnUserStyle}
                  onChange={(val) => onUpdateSettings('learnUserStyle', val)}
                  ariaLabel={t('التعلّم من أسلوب المستخدم', 'Adaptive Style Learning')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Sparkles className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('شريط الاقتراحات التنبؤية', 'Predictive Suggestion Bar')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.predictiveBar}
                  onChange={(val) => onUpdateSettings('predictiveBar', val)}
                  ariaLabel={t('الاقتراحات التنبؤية', 'Predictive Suggestion Bar')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#5AC8FA">
                    <Waves className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('الكتابة بالسحب (Swipe / Glide)', 'Swipe / Glide Typing')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.swipeTyping}
                  onChange={(val) => onUpdateSettings('swipeTyping', val)}
                  ariaLabel={t('الكتابة بالسحب', 'Swipe Typing')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF3B30">
                    <Mic className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('الإملاء الصوتي', 'Voice Dictation')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.voiceDictation}
                  onChange={(val) => onUpdateSettings('voiceDictation', val)}
                  ariaLabel={t('الإملاء الصوتي', 'Voice Dictation')}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('الأصوات والاهتزاز والمساعدات', 'Sound, Haptics & Helpers')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Volume2 className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('أصوات نقر المفاتيح', 'Key Click Sounds')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.keyClickSounds}
                  onChange={(val) => onUpdateSettings('keyClickSounds', val)}
                  ariaLabel={t('أصوات نقر المفاتيح', 'Key Click Sounds')}
                />
              </div>

              {settings.keyClickSounds && (
                <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                  <span className="rtl:pr-[42px] ltr:pl-[42px] text-[16px]">
                    {t('مستوى صوت المفاتيح', 'Key Sound Volume')}
                  </span>
                  <SettingsDropdown
                    value={settings.soundVolume}
                    options={soundVolumeOptions}
                    onChange={(val) => onUpdateSettings('soundVolume', val)}
                    ariaLabel={t('مستوى صوت المفاتيح', 'Key Sound Volume')}
                  />
                </div>
              )}

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#34C759">
                    <Vibrate className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('الاهتزاز اللمسي (Haptics)', 'Haptic Feedback')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.hapticFeedback}
                  onChange={(val) => onUpdateSettings('hapticFeedback', val)}
                  ariaLabel={t('الاهتزاز اللمسي', 'Haptic Feedback')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <span className="rtl:pr-[42px] ltr:pl-[42px] text-[16px]">
                  {t('تكبير الحرف الأول تلقائياً', 'Auto-Capitalization')}
                </span>
                <ToggleSwitch
                  checked={settings.autoCapitalization}
                  onChange={(val) => onUpdateSettings('autoCapitalization', val)}
                  ariaLabel={t('تكبير الحرف الأول', 'Auto-Capitalization')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <span className="rtl:pr-[42px] ltr:pl-[42px] text-[16px]">
                  {t('نقطة "." بالضغط مرتين على المسافة', 'Double-Space "." Shortcut')}
                </span>
                <ToggleSwitch
                  checked={settings.doubleSpacePeriod}
                  onChange={(val) => onUpdateSettings('doubleSpacePeriod', val)}
                  ariaLabel={t('نقطة المسافة المزدوجة', 'Double-Space Period')}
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
        <SubHeader title={t('اللغات والتخطيطات', 'Languages & Layouts')} />
        <div className="space-y-6 px-4 pt-5">
          <section>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#007AFF">
                    <Languages className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('الكتابة بعدة لغات معاً', 'Multilingual Typing')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.simultaneousMultilingual}
                  onChange={(val) => onUpdateSettings('simultaneousMultilingual', val)}
                  ariaLabel={t('الكتابة بعدة لغات في وقت واحد', 'Multilingual Typing')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#30B0C7">
                    <Globe className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('اللغة الأساسية عند الفتح', 'Default Keyboard Language')}</span>
                </div>
                <SettingsDropdown
                  value={settings.primaryLanguage}
                  options={primaryLangOptions}
                  onChange={(val) => onUpdateSettings('primaryLanguage', val)}
                  ariaLabel={t('اللغة الأساسية', 'Default Keyboard Language')}
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2">
                <span className="rtl:pr-[42px] ltr:pl-[42px] text-[16px]">
                  {t('تنسيق الأرقام', 'Numeral Style')}
                </span>
                <SettingsDropdown
                  value={settings.numeralStyle}
                  options={numeralOptions}
                  onChange={(val) => onUpdateSettings('numeralStyle', val)}
                  ariaLabel={t('تنسيق الأرقام', 'Numeral Style')}
                />
              </div>
            </div>
            <p className="mt-2 px-4 text-[12.5px] leading-relaxed text-[var(--kb-secondary-label)]">
              {t(
                'يدعم الكيبورد لغتين فقط (العربية والإنجليزية) ويتعرّف عليهما معاً أثناء الكتابة أو السحب.',
                'Supports Arabic and English simultaneously while typing or swiping, with instant switching via the globe key.'
              )}
            </p>
          </section>

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t(
                `اللغات المتاحة (${settings.enabledLanguages.length} من ${Object.keys(LANGUAGE_META).length} مفعّلة)`,
                `Available Languages (${settings.enabledLanguages.length} of ${Object.keys(LANGUAGE_META).length} active)`
              )}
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
                    className={`flex min-h-[48px] w-full items-center justify-between px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                      idx < arr.length - 1 ? 'border-b border-[var(--kb-separator)]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[16px] font-medium text-black dark:text-white">
                        {isEn ? (code === 'ar' ? 'Arabic' : 'English') : meta.nameAr}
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
        <SubHeader title={t('الحافظة والاختصارات', 'Clipboard & Shortcuts')} />
        <div className="space-y-6 px-4 pt-5">
          {/* Clipboard Section */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('الحافظة الذكية', 'Smart Clipboard')}
            </h3>
            <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
                <div className="flex items-center gap-3">
                  <SettingsIconBadge color="#FF9500">
                    <ClipboardList className="h-4 w-4" />
                  </SettingsIconBadge>
                  <span className="text-[16px]">{t('حفظ سجل الحافظة', 'Save Clipboard History')}</span>
                </div>
                <ToggleSwitch
                  checked={settings.clipboardHistoryEnabled}
                  onChange={(val) => onUpdateSettings('clipboardHistoryEnabled', val)}
                  ariaLabel={t('حفظ سجل الحافظة', 'Save Clipboard History')}
                />
              </div>

              {clipboardItems.length === 0 ? (
                <div className="px-4 py-5 text-center text-[14px] text-[var(--kb-secondary-label)]">
                  {t('لا توجد عناصر منسوخة حالياً.', 'No copied items yet.')}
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
                      aria-label={t('حذف', 'Delete')}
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
                  {t('إفراغ الحافظة بالكامل', 'Clear All Clipboard')}
                </button>
              )}
            </div>
          </section>

          {/* Add Shortcut */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('إضافة اختصار نصي جديد', 'Add New Text Shortcut')}
            </h3>
            <form onSubmit={handleShortcutSubmit} className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
              <div className="flex items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px]">{t('العبارة الكاملة', 'Phrase')}</label>
                <input
                  type="text"
                  value={newReplacement}
                  onChange={(e) => setNewReplacement(e.target.value)}
                  placeholder={t('مثال: السلام عليكم ورحمة الله', 'e.g. On my way!')}
                  className="flex-1 bg-transparent text-end text-[15px] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5">
                <label className="w-24 text-[15px]">{t('الاختصار', 'Shortcut')}</label>
                <input
                  type="text"
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value)}
                  placeholder={t('مثال: سل', 'e.g. omw')}
                  className="flex-1 bg-transparent text-end text-[15px] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!newTrigger.trim() || !newReplacement.trim()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-[16px] font-medium text-[#007AFF] disabled:opacity-40 dark:text-[#0A84FF]"
              >
                <Plus className="h-4 w-4" />
                <span>{t('إضافة الاختصار', 'Add Shortcut')}</span>
              </button>
            </form>
          </section>

          {/* Saved Shortcuts */}
          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t(`الاختصارات المحفوظة (${shortcuts.length})`, `Saved Shortcuts (${shortcuts.length})`)}
            </h3>
            <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
              {shortcuts.length === 0 ? (
                <div className="px-4 py-6 text-center text-[14px] text-[var(--kb-secondary-label)]">
                  {t('لا توجد اختصارات محفوظة.', 'No saved shortcuts.')}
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
                      aria-label={t(`حذف ${sc.trigger}`, `Delete ${sc.trigger}`)}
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
        <SubHeader title={t('الخصوصية والأمان', 'Privacy & Security')} />
        <div className="space-y-6 px-4 pt-5">
          <div className="rounded-[12px] bg-[var(--kb-card-bg)]">
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#34C759">
                  <Shield className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">
                  {t('معالجة محلية على الجهاز فقط', 'On-Device Local Processing')}
                </span>
              </div>
              <ToggleSwitch
                checked={settings.localProcessingOnly}
                onChange={(val) => onUpdateSettings('localProcessingOnly', val)}
                ariaLabel={t('معالجة محلية', 'On-Device Processing')}
              />
            </div>

            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#636366">
                  <EyeOff className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">
                  {t('وضع التصفح الخاص (إيقاف التعلّم)', 'Incognito Mode')}
                </span>
              </div>
              <ToggleSwitch
                checked={settings.incognitoMode}
                onChange={(val) => onUpdateSettings('incognitoMode', val)}
                ariaLabel={t('وضع التصفح الخاص', 'Incognito Mode')}
              />
            </div>

            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2">
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#007AFF">
                  <Lock className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">
                  {t('حماية حقول كلمات المرور', 'Protect Password Fields')}
                </span>
              </div>
              <ToggleSwitch
                checked={settings.excludeSensitiveFields}
                onChange={(val) => onUpdateSettings('excludeSensitiveFields', val)}
                ariaLabel={t('حماية حقول كلمات المرور', 'Protect Password Fields')}
              />
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[48px] w-full items-center gap-3 px-4 py-2 text-start text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/5"
              >
                <SettingsIconBadge color="#8E8E93">
                  <RotateCcw className="h-4 w-4" />
                </SettingsIconBadge>
                <span className="text-[16px]">
                  {t('استعادة الإعدادات الافتراضية', 'Reset All Settings')}
                </span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-[14px] font-medium text-[#FF3B30]">
                  {t('تأكيد الاستعادة؟', 'Confirm reset?')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-black/5 px-3 py-1.5 text-[13px] font-medium dark:bg-white/10"
                  >
                    {t('إلغاء', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSettings();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-[#FF3B30] px-3 py-1.5 text-[13px] font-medium text-white"
                  >
                    {t('استعادة', 'Reset')}
                  </button>
                </div>
              </div>
            )}
          </div>
          <p className="px-4 text-[12.5px] leading-relaxed text-[var(--kb-secondary-label)]">
            {t(
              'تبقى جميع بيانات الكتابة وسجل الحافظة مخزنة محلياً على جهازك فقط.',
              'All typing data and clipboard history remain stored locally on your device only.'
            )}
          </p>
        </div>
      </div>
    );
  }

  // SUB-PAGE 7: حل المشاكل والتشخيص (Troubleshooting)
  if (page === 'troubleshoot') {
    return (
      <div className="flex flex-col pb-12">
        <SubHeader title={t('حل المشاكل والتشخيص', 'Troubleshooting')} />
        <div className="space-y-6 px-4 pt-5">
          {diagStatus && (
            <div className="flex items-center gap-2.5 rounded-[12px] bg-[#34C759]/12 px-4 py-3 text-[14px] font-medium text-[#248A3D] dark:text-[#30D158]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{diagStatus}</span>
            </div>
          )}

          <section>
            <h3 className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
              {t('أدوات الإصلاح السريع', 'Quick Fix Tools')}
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
                      ? t('تم تفعيل محرك الصوت والاهتزاز بنجاح.', 'Audio & haptic engine activated.')
                      : t('المتصفح لا يدعم Web Audio، تحقق من إعدادات الصوت.', 'Web Audio not supported in this browser.')
                  );
                }}
                className="flex min-h-[50px] w-full items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5 text-start hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">
                    {t('إصلاح واختبار الصوت والاهتزاز', 'Test & Fix Sound & Haptics')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {t('يفك حظر الصوت التلقائي ويصدر نغمة اختبار', 'Unlocks Web Audio and plays a test click')}
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">
                  {t('اختبار', 'Test')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearLearnedWords();
                  onUpdateSettings('smartAutocorrect', true);
                  setDiagStatus(
                    t(
                      'تمت إعادة معايرة قاموس التصحيح التلقائي وإزالة الكلمات الخاطئة.',
                      'Autocorrect dictionary recalibrated.'
                    )
                  );
                }}
                className="flex min-h-[50px] w-full items-center justify-between border-b border-[var(--kb-separator)] px-4 py-2.5 text-start hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">
                    {t('إصلاح التصحيح التلقائي الخاطئ', 'Fix Incorrect Autocorrect')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {t('ينظف الكلمات المحفوظة ويعيد ضبط دقة الاقتراحات', 'Clears saved corrections and resets prediction accuracy')}
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">
                  {t('إصلاح', 'Fix')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateSettings('oneHandedMode', 'off');
                  onUpdateSettings('customHeightScale', 1.0);
                  onUpdateSettings('heightPreset', 'standard');
                  setDiagStatus(
                    t(
                      'تمت إعادة حجم الكيبورد وموضعه للوضع القياسي الكامل.',
                      'Keyboard size and alignment restored to standard 100%.'
                    )
                  );
                }}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-start hover:bg-black/[0.02]"
              >
                <div>
                  <div className="text-[16px] font-medium">
                    {t('إصلاح انزياح أو صغر الكيبورد', 'Reset Keyboard Alignment & Scale')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {t('يعيد الكيبورد للعرض الكامل والارتفاع الطبيعي 100%', 'Restores full width and 100% standard height')}
                  </div>
                </div>
                <span className="text-[14px] font-medium text-[#007AFF]">
                  {t('ضبط', 'Reset')}
                </span>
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
      <header className="sticky top-0 z-20 border-b border-[var(--kb-separator)] bg-[#F2F2F7]/90 px-3.5 pt-3.5 pb-3 backdrop-blur-xl sm:px-4 dark:bg-black/90">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {!iconError ? (
              <img
                src="/src/assets/images/open_keybord_logo_1796469307434.jpg"
                alt="Open-Keybord"
                referrerPolicy="no-referrer"
                onError={() => setIconError(true)}
                className="h-10 w-10 shrink-0 rounded-[12px] object-cover shadow-xs ring-1 ring-black/10 sm:h-12 sm:w-12 sm:rounded-[14px] dark:ring-white/15"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#007AFF] text-white shadow-xs sm:h-12 sm:w-12 sm:rounded-[14px]">
                <Keyboard className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
            )}
            <div dir="ltr" className="flex items-baseline gap-1.5 sm:gap-2">
              <h1 className="text-left text-[20px] font-bold tracking-tight text-black dark:text-white sm:text-[26px]">
                Open-Keybord
              </h1>
              <span className="text-[13px] font-semibold tabular-nums text-[var(--kb-secondary-label)] sm:text-[14px]">
                {APP_VERSION}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Language Switcher ("تغيير اللغة") with ONLY Arabic & English */}
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={langMenuOpen}
                aria-label={t('تغيير اللغة', 'Change Language')}
                className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--kb-separator)] bg-[var(--kb-card-bg)] px-3 py-1.5 text-[13px] font-medium text-black shadow-2xs transition-colors hover:bg-black/5 active:scale-95 dark:text-white dark:hover:bg-white/10"
              >
                <Globe className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>{t('تغيير اللغة', 'Change Language')}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#8E8E93] transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {langMenuOpen && (
                <div
                  role="menu"
                  className="rtl:left-0 ltr:right-0 absolute top-full z-50 mt-1.5 min-w-[180px] overflow-hidden rounded-[14px] border border-black/10 bg-white/95 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-white/15 dark:bg-[#2C2C2E]/95"
                >
                  {(['ar', 'en'] as LanguageCode[]).map((code) => {
                    const selected = settings.appLanguage === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSwitchLanguage(code);
                          setLangMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-start text-[14.5px] text-black transition-colors hover:bg-[#007AFF]/10 dark:text-white dark:hover:bg-white/10"
                      >
                        <div className="flex flex-col">
                          <span className={selected ? 'font-semibold' : 'font-normal'}>
                            {code === 'ar' ? 'العربية' : 'English'}
                          </span>
                          <span className="text-[11.5px] text-[var(--kb-secondary-label)]">
                            {code === 'ar' ? 'Arabic' : 'الإنجليزية'}
                          </span>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#007AFF] dark:text-[#0A84FF]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {onOpenMobileKeyboard && (
              <button
                type="button"
                onClick={onOpenMobileKeyboard}
                className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[#007AFF] px-3.5 py-1.5 text-[13px] font-medium text-white shadow-xs transition-transform active:scale-95 lg:hidden dark:bg-[#0A84FF]"
              >
                <Keyboard className="h-4 w-4" />
                <span>{t('تجربة الكيبورد', 'Try Keyboard')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-6 px-4 pt-5">
        {/* Category Group 1: المظهر واللغات */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            {t('التخصيص واللغات', 'Appearance & Languages')}
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('appearance')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#5856D6">
                  <Layers className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('المظهر وأشكال الكيبورد', 'Appearance & Keyboard Styles')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {isEn ? STYLE_EN_META[currentStyleMeta.id].name : currentStyleMeta.nameAr} ·{' '}
                    {isEn ? THEME_EN_NAMES[currentThemeMeta.id] : currentThemeMeta.nameAr}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setPage('languages')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#007AFF">
                  <Globe className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('اللغات والتخطيطات', 'Languages & Layouts')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)] tabular-nums">
                    {isEn
                      ? `${settings.enabledLanguages.length === 1 ? '1 language' : '2 languages'} active · Primary: ${
                          settings.primaryLanguage === 'ar' ? 'Arabic' : 'English'
                        }`
                      : `مفعّل ${settings.enabledLanguages.length === 1 ? 'لغة واحدة' : 'لغتين'} · الأساسية ${
                          LANGUAGE_META[settings.primaryLanguage]?.nameAr || 'العربية'
                        }`}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>

        {/* Category Group 2: الكتابة والحافظة */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            {t('الكتابة والإنتاجية', 'Typing & Productivity')}
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('typing')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#34C759">
                  <Type className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('الكتابة والتصحيح الذكي', 'Typing & Smart Correction')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {t(
                      'التصحيح التلقائي، السحب، الإملاء، الصوت والاهتزاز',
                      'Autocorrect, swipe, dictation, sound & haptics'
                    )}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setPage('clipboard_shortcuts')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#FF9500">
                  <ClipboardList className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('الحافظة والاختصارات النصية', 'Clipboard & Text Shortcuts')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)] tabular-nums">
                    {isEn
                      ? `${clipboardItems.length} clipboard · ${shortcuts.length} shortcuts`
                      : `${clipboardItems.length} بالحافظة · ${shortcuts.length} اختصار نصي`}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>

        {/* Category Group 3: الخصوصية وحل المشاكل */}
        <section>
          <p className="mb-2 px-4 text-[13px] font-medium text-[var(--kb-secondary-label)]">
            {t('الأمان والدعم', 'Security & Support')}
          </p>
          <div className="overflow-hidden rounded-[12px] bg-[var(--kb-card-bg)]">
            <button
              type="button"
              onClick={() => setPage('privacy')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--kb-separator)] px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#636366">
                  <Shield className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('الخصوصية والأمان', 'Privacy & Security')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {settings.incognitoMode
                      ? t('وضع التصفح الخاص نشط', 'Incognito mode active')
                      : t('التحكم بالبيانات والخصوصية', 'Manage data & privacy')}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setPage('troubleshoot')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3">
                <SettingsIconBadge color="#FF3B30">
                  <Wrench className="h-4 w-4" />
                </SettingsIconBadge>
                <div>
                  <div className="text-[16px] font-medium text-black dark:text-white">
                    {t('حل المشاكل والتشخيص', 'Troubleshooting & Diagnostics')}
                  </div>
                  <div className="text-[12.5px] text-[var(--kb-secondary-label)]">
                    {t(
                      'فحص الصوت، الميكروفون، وإصلاح الأخطاء',
                      'Test sound, autocorrect & layout alignment'
                    )}
                  </div>
                </div>
              </div>
              <ChevronLeft className={`h-4 w-4 shrink-0 text-[#8E8E93] ${isEn ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
