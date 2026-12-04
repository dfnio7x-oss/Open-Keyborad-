export type LanguageCode =
  | 'ar'
  | 'en'
  | 'fr'
  | 'es'
  | 'de'
  | 'tr'
  | 'it'
  | 'pt'
  | 'ru'
  | 'ur'
  | 'fa'
  | 'id';

export type KeyboardStyleId =
  | 'classic'
  | 'glass'
  | 'minimal'
  | 'mechanical'
  | 'neon'
  | 'rounded';

export type KeyboardThemeId =
  | 'classic-light'
  | 'classic-dark'
  | 'midnight-blue'
  | 'sage-mint'
  | 'warm-sand'
  | 'plum-nocturne'
  | 'aurora-ocean'
  | 'obsidian-carbon';

export type AccentColorId = 'blue' | 'indigo' | 'emerald' | 'rose' | 'amber' | 'cyan';

export type KeyboardHeightPreset = 'compact' | 'standard' | 'tall';

export type OneHandedMode = 'off' | 'left' | 'right';

export type NumeralStyle = 'western' | 'arabic-indic';

export type SoundVolume = 'low' | 'medium' | 'high';

export interface TextShortcut {
  id: string;
  trigger: string;
  replacement: string;
}

export interface ClipboardItem {
  id: string;
  text: string;
  createdAt: number;
  pinned?: boolean;
}

export interface LearnedWordEntry {
  word: string;
  count: number;
  lang: LanguageCode;
  lastUsed: number;
}

export type EmojiCategory =
  | 'recent'
  | 'smileys'
  | 'people'
  | 'nature'
  | 'food'
  | 'activities'
  | 'travel'
  | 'objects'
  | 'symbols'
  | 'flags';

export interface EmojiEntry {
  char: string;
  nameAr: string;
  nameEn: string;
  keywords: string[];
  category: EmojiCategory;
}

export interface KeyboardSettings {
  // Appearance & Style
  keyboardStyle: KeyboardStyleId;
  themeId: KeyboardThemeId;
  accentColor: AccentColorId;
  keyRadius: number; // 3 to 18 px
  glassOpacity: number; // 0.1 to 0.45
  glassBlur: number; // 8 to 24 px
  heightPreset: KeyboardHeightPreset;
  customHeightScale: number; // 0.85 to 1.2
  oneHandedMode: OneHandedMode;
  keyPopupPreview: boolean;
  showNumberRow: boolean;

  // Typing
  smartAutocorrect: boolean;
  learnUserStyle: boolean;
  predictiveBar: boolean;
  swipeTyping: boolean;
  voiceDictation: boolean;
  clipboardHistoryEnabled: boolean;
  maxClipboardItems: number;
  autoCapitalization: boolean;
  doubleSpacePeriod: boolean;
  keyClickSounds: boolean;
  soundVolume: SoundVolume;
  hapticFeedback: boolean;

  // Languages
  enabledLanguages: LanguageCode[];
  primaryLanguage: LanguageCode;
  simultaneousMultilingual: boolean;
  numeralStyle: NumeralStyle;

  // Privacy
  localProcessingOnly: boolean;
  incognitoMode: boolean;
  excludeSensitiveFields: boolean;
}

export interface KeyboardThemePalette {
  id: KeyboardThemeId;
  nameAr: string;
  isDark: boolean;
  backdrop: string;
  predictiveBg: string;
  predictiveDivider: string;
  keyBg: string;
  keyActiveBg: string;
  keyText: string;
  keyShadow: string;
  specialKeyBg: string;
  specialKeyActiveBg: string;
  specialKeyText: string;
  popupBg: string;
  popupText: string;
  popupBorder: string;
  drawerBg: string;
  drawerCardBg: string;
  glassGradient: string;
}

export interface PredictionCandidate {
  text: string;
  type: 'exact' | 'autocorrect' | 'completion' | 'next' | 'shortcut';
  lang: LanguageCode;
  isOriginalQuote?: boolean;
}
