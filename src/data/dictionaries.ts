import {
  AccentColorId,
  KeyboardSettings,
  KeyboardStyleId,
  KeyboardThemeId,
  KeyboardThemePalette,
  LanguageCode,
  TextShortcut,
} from '../types/keyboard';

export const APP_VERSION = 'v1.0.0';

export const DEFAULT_SETTINGS: KeyboardSettings = {
  appLanguage: 'ar',
  appColorMode: 'light',
  keyboardStyle: 'classic',
  themeId: 'classic-light',
  accentColor: 'blue',
  keyRadius: 6,
  glassOpacity: 0.22,
  glassBlur: 14,
  customBgEnabled: true,
  customBgDim: 0.34,
  customBgKeyAlpha: 0.56,
  heightPreset: 'standard',
  customHeightScale: 1.0,
  oneHandedMode: 'off',
  keyPopupPreview: true,
  showNumberRow: false,

  smartAutocorrect: true,
  learnUserStyle: true,
  predictiveBar: true,
  swipeTyping: true,
  voiceDictation: true,
  clipboardHistoryEnabled: true,
  maxClipboardItems: 25,
  autoCapitalization: true,
  doubleSpacePeriod: true,
  keyClickSounds: true,
  soundVolume: 'medium',
  hapticFeedback: true,

  enabledLanguages: ['ar', 'en'],
  primaryLanguage: 'ar',
  simultaneousMultilingual: true,
  numeralStyle: 'arabic',

  localProcessingOnly: true,
  incognitoMode: false,
  excludeSensitiveFields: true,
};

export const DEFAULT_SHORTCUTS: TextShortcut[] = [
  { id: 'sc-1', trigger: 'سل', replacement: 'السلام عليكم ورحمة الله وبركاته' },
  { id: 'sc-2', trigger: 'شكر', replacement: 'شكراً جزيلاً لك' },
  { id: 'sc-3', trigger: 'صباح', replacement: 'صباح الخير والسعادة' },
  { id: 'sc-4', trigger: 'omw', replacement: 'On my way!' },
  { id: 'sc-5', trigger: 'brb', replacement: 'Be right back' },
  { id: 'sc-6', trigger: '@@', replacement: 'name@example.com' },
];

export interface KeyboardStyleMeta {
  id: KeyboardStyleId;
  nameAr: string;
  descAr: string;
}

export const KEYBOARD_STYLES: KeyboardStyleMeta[] = [
  {
    id: 'classic',
    nameAr: 'كلاسيكي أصلي',
    descAr: 'أزرار واضحة بحافة سفلية خفيفة',
  },
  {
    id: 'glass',
    nameAr: 'زجاجي شفاف (Glass)',
    descAr: 'مفاتيح ضبابية شفافة مع لمعان زجاجي',
  },
  {
    id: 'minimal',
    nameAr: 'حد أدنى (بلا حدود)',
    descAr: 'أحرف عائمة أنيقة بدون صناديق ظاهرة',
  },
  {
    id: 'mechanical',
    nameAr: 'ميكانيكي بارز (3D)',
    descAr: 'أزرار عميقة بإحساس ضغط ملموس',
  },
  {
    id: 'neon',
    nameAr: 'نيون متوهج',
    descAr: 'إطار مضيء بلون التمييز حول كل مفتاح',
  },
  {
    id: 'rounded',
    nameAr: 'ناعم مستدير',
    descAr: 'حواف ناعمة ومستديرة بتباعد مريح',
  },
];

export const KEYBOARD_THEMES: Record<KeyboardThemeId, KeyboardThemePalette> = {
  'classic-light': {
    id: 'classic-light',
    nameAr: 'كلاسيكي فاتح',
    isDark: false,
    backdrop: '#CFD3DA',
    predictiveBg: '#D8DCE2',
    predictiveDivider: 'rgba(60, 60, 67, 0.18)',
    keyBg: '#FFFFFF',
    keyActiveBg: '#E5E7EB',
    keyText: '#000000',
    keyShadow: '0 1px 0 rgba(0, 0, 0, 0.35)',
    specialKeyBg: '#AEB3BE',
    specialKeyActiveBg: '#FFFFFF',
    specialKeyText: '#000000',
    popupBg: '#FFFFFF',
    popupText: '#000000',
    popupBorder: 'rgba(0,0,0,0.12)',
    drawerBg: '#D7DBE2',
    drawerCardBg: '#FFFFFF',
    glassGradient: 'linear-gradient(135deg, #DBEAFE 0%, #EDE9FE 50%, #FCE7F3 100%)',
  },
  'classic-dark': {
    id: 'classic-dark',
    nameAr: 'كلاسيكي داكن',
    isDark: true,
    backdrop: '#1C1C1E',
    predictiveBg: '#232325',
    predictiveDivider: 'rgba(255, 255, 255, 0.14)',
    keyBg: '#636366',
    keyActiveBg: '#8E8E93',
    keyText: '#FFFFFF',
    keyShadow: '0 1px 0 rgba(0, 0, 0, 0.55)',
    specialKeyBg: '#3A3A3C',
    specialKeyActiveBg: '#636366',
    specialKeyText: '#FFFFFF',
    popupBg: '#7C7C80',
    popupText: '#FFFFFF',
    popupBorder: 'rgba(255,255,255,0.15)',
    drawerBg: '#1C1C1E',
    drawerCardBg: '#2C2C2E',
    glassGradient: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #311038 100%)',
  },
  'midnight-blue': {
    id: 'midnight-blue',
    nameAr: 'أزرق منتصف الليل',
    isDark: true,
    backdrop: '#0F172A',
    predictiveBg: '#162033',
    predictiveDivider: 'rgba(148, 163, 184, 0.2)',
    keyBg: '#27354F',
    keyActiveBg: '#3B4E73',
    keyText: '#F8FAFC',
    keyShadow: '0 1px 0 rgba(2, 6, 23, 0.65)',
    specialKeyBg: '#1A2438',
    specialKeyActiveBg: '#2D3E5E',
    specialKeyText: '#CBD5E1',
    popupBg: '#334566',
    popupText: '#FFFFFF',
    popupBorder: 'rgba(255,255,255,0.15)',
    drawerBg: '#0F172A',
    drawerCardBg: '#1E293B',
    glassGradient: 'linear-gradient(135deg, #020617 0%, #0C4A6E 50%, #1E3A8A 100%)',
  },
  'sage-mint': {
    id: 'sage-mint',
    nameAr: 'أخضر ساجي هادئ',
    isDark: false,
    backdrop: '#D2DDD6',
    predictiveBg: '#DCE6E0',
    predictiveDivider: 'rgba(30, 58, 46, 0.16)',
    keyBg: '#F9FCF9',
    keyActiveBg: '#E4EFE8',
    keyText: '#14261C',
    keyShadow: '0 1px 0 rgba(20, 38, 28, 0.28)',
    specialKeyBg: '#B2C4B9',
    specialKeyActiveBg: '#F9FCF9',
    specialKeyText: '#14261C',
    popupBg: '#FFFFFF',
    popupText: '#14261C',
    popupBorder: 'rgba(20,38,28,0.12)',
    drawerBg: '#D8E3DC',
    drawerCardBg: '#F7FBF8',
    glassGradient: 'linear-gradient(135deg, #D1FAE5 0%, #CCFBF1 50%, #E0F2FE 100%)',
  },
  'warm-sand': {
    id: 'warm-sand',
    nameAr: 'تيتانيوم رملي دافئ',
    isDark: false,
    backdrop: '#DDD6CE',
    predictiveBg: '#E6E0D8',
    predictiveDivider: 'rgba(58, 48, 38, 0.16)',
    keyBg: '#FDFBF8',
    keyActiveBg: '#EFEAE3',
    keyText: '#1E1A16',
    keyShadow: '0 1px 0 rgba(40, 32, 24, 0.3)',
    specialKeyBg: '#BFB6AA',
    specialKeyActiveBg: '#FDFBF8',
    specialKeyText: '#1E1A16',
    popupBg: '#FFFFFF',
    popupText: '#1E1A16',
    popupBorder: 'rgba(40,32,24,0.12)',
    drawerBg: '#E4DDD5',
    drawerCardBg: '#FAF7F2',
    glassGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FFEDD5 50%, #FCE7F3 100%)',
  },
  'plum-nocturne': {
    id: 'plum-nocturne',
    nameAr: 'برقوقي ليلي',
    isDark: true,
    backdrop: '#1F1624',
    predictiveBg: '#271D2D',
    predictiveDivider: 'rgba(216, 180, 254, 0.16)',
    keyBg: '#41324B',
    keyActiveBg: '#594566',
    keyText: '#FAF5FF',
    keyShadow: '0 1px 0 rgba(10, 4, 15, 0.65)',
    specialKeyBg: '#2D2135',
    specialKeyActiveBg: '#41324B',
    specialKeyText: '#E9D5FF',
    popupBg: '#554162',
    popupText: '#FFFFFF',
    popupBorder: 'rgba(255,255,255,0.15)',
    drawerBg: '#1F1624',
    drawerCardBg: '#2E2236',
    glassGradient: 'linear-gradient(135deg, #2E1065 0%, #581C87 50%, #831843 100%)',
  },
  'aurora-ocean': {
    id: 'aurora-ocean',
    nameAr: 'شفق قطبي متدرج',
    isDark: true,
    backdrop: '#0B1D2A',
    predictiveBg: '#102738',
    predictiveDivider: 'rgba(125, 211, 252, 0.18)',
    keyBg: '#183B52',
    keyActiveBg: '#235575',
    keyText: '#ECFEFF',
    keyShadow: '0 1px 0 rgba(3, 12, 20, 0.65)',
    specialKeyBg: '#102A3C',
    specialKeyActiveBg: '#1C4661',
    specialKeyText: '#BAE6FD',
    popupBg: '#225270',
    popupText: '#FFFFFF',
    popupBorder: 'rgba(186,230,253,0.2)',
    drawerBg: '#0B1D2A',
    drawerCardBg: '#133145',
    glassGradient: 'linear-gradient(135deg, #064E3B 0%, #0E7490 50%, #1D4ED8 100%)',
  },
  'obsidian-carbon': {
    id: 'obsidian-carbon',
    nameAr: 'كربون أسود فحمي',
    isDark: true,
    backdrop: '#09090B',
    predictiveBg: '#111114',
    predictiveDivider: 'rgba(255, 255, 255, 0.1)',
    keyBg: '#27272A',
    keyActiveBg: '#3F3F46',
    keyText: '#FAFAFA',
    keyShadow: '0 1px 0 rgba(0, 0, 0, 0.8)',
    specialKeyBg: '#18181B',
    specialKeyActiveBg: '#27272A',
    specialKeyText: '#D4D4D8',
    popupBg: '#3F3F46',
    popupText: '#FFFFFF',
    popupBorder: 'rgba(255,255,255,0.14)',
    drawerBg: '#09090B',
    drawerCardBg: '#18181B',
    glassGradient: 'linear-gradient(135deg, #09090B 0%, #27272A 50%, #18181B 100%)',
  },
};

export const ACCENT_COLORS: Record<AccentColorId, { nameAr: string; hex: string; darkHex: string }> = {
  blue: { nameAr: 'أزرق سماوي', hex: '#007AFF', darkHex: '#0A84FF' },
  indigo: { nameAr: 'نيلي عميق', hex: '#5856D6', darkHex: '#5E5CE6' },
  emerald: { nameAr: 'أخضر حيوي', hex: '#34C759', darkHex: '#30D158' },
  rose: { nameAr: 'وردي مرجاني', hex: '#FF2D55', darkHex: '#FF375F' },
  amber: { nameAr: 'كهرماني دافئ', hex: '#FF9500', darkHex: '#FF9F0A' },
  cyan: { nameAr: 'فيروزي لامع', hex: '#06B6D4', darkHex: '#22D3EE' },
};

export interface LanguageMetaItem {
  code: LanguageCode;
  nameAr: string;
  nativeName: string;
  spaceLabel: string;
  returnLabel: string;
  dir: 'rtl' | 'ltr';
  speechLocale: string;
  isRtlScript: boolean;
}

export const LANGUAGE_META: Record<LanguageCode, LanguageMetaItem> = {
  ar: {
    code: 'ar',
    nameAr: 'العربية',
    nativeName: 'العربية',
    spaceLabel: 'مسافة',
    returnLabel: 'تم',
    dir: 'rtl',
    speechLocale: 'ar-SA',
    isRtlScript: true,
  },
  en: {
    code: 'en',
    nameAr: 'الإنجليزية',
    nativeName: 'English',
    spaceLabel: 'space',
    returnLabel: 'return',
    dir: 'ltr',
    speechLocale: 'en-US',
    isRtlScript: false,
  },
};

export const LANGUAGE_ROWS: Record<LanguageCode, string[][]> = {
  ar: [
    ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
    ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
    ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ'],
  ],
  en: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  ],
};

// الأرقام العربية (1 2 3)
export const NUMBER_ROWS_ARABIC: string[][] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
  ['.', ',', '?', '!', "'"],
];

// الأرقام الهندية (١ ٢ ٣)
export const NUMBER_ROWS_INDIC: string[][] = [
  ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'],
  ['-', '/', ':', '؛', '(', ')', '﷼', '&', '@', '"'],
  ['.', '،', '؟', '!', "'"],
];

export const SYMBOL_ROWS: string[][] = [
  ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
  ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'],
  ['.', ',', '?', '!', "'"],
];

export const KEY_ALTERNATES: Record<string, string[]> = {
  ا: ['أ', 'إ', 'آ', 'ء', 'ى'],
  ه: ['ة', 'ه'],
  ي: ['ى', 'ئ'],
  و: ['ؤ'],
  ج: ['د', 'ذ'],
  د: ['ذ'],
  ظ: ['ذ', 'ض'],
  ت: ['ة', 'ث'],
  لا: ['لأ', 'لإ', 'لآ'],
  a: ['à', 'á', 'â', 'ä', 'æ', 'ã', 'å'],
  e: ['è', 'é', 'ê', 'ë', 'ē'],
  i: ['î', 'ï', 'í', 'ì', 'ī'],
  o: ['ô', 'ö', 'ò', 'ó', 'œ', 'ø'],
  u: ['û', 'ü', 'ù', 'ú', 'ū'],
  c: ['ç', 'ć', 'č'],
  n: ['ñ', 'ń'],
  s: ['ß', 'ś', 'š'],
  '.': ['…', '،', '؛'],
  '?': ['؟', '¿'],
};

export const BASE_DICTIONARIES: Record<LanguageCode, string[]> = {
  ar: [
    'السلام', 'عليكم', 'ورحمة', 'الله', 'وبركاته', 'مرحبا', 'أهلا', 'كيف', 'حالك', 'اليوم',
    'صباح', 'الخير', 'مساء', 'النور', 'شكرا', 'جزيلا', 'لك', 'عفوا', 'ممتاز', 'جميل',
    'جدا', 'رائع', 'أنت', 'أنا', 'نحن', 'هو', 'هي', 'هم', 'هذا', 'هذه', 'ذلك', 'تلك',
    'في', 'من', 'إلى', 'على', 'عن', 'مع', 'بين', 'عند', 'قبل', 'بعد', 'حول', 'خلال',
    'نعم', 'لا', 'ربما', 'طبعا', 'أكيد', 'بالتأكيد', 'موافق', 'حسنا', 'تمام', 'إن', 'شاء',
    'ما', 'ماذا', 'لماذا', 'متى', 'أين', 'كم', 'هل', 'الآن', 'غدا', 'أمس', 'قريبا',
    'الوقت', 'الساعة', 'الأسبوع', 'الشهر', 'السنة', 'العمل', 'المنزل', 'البيت',
    'المدرسة', 'الجامعة', 'الشركة', 'المشروع', 'التطبيق', 'الكيبورد', 'لوحة', 'المفاتيح',
    'الهاتف', 'الجوال', 'الشاشة', 'الإعدادات', 'المظهر', 'الكتابة', 'اللغة',
    'العربية', 'الإنجليزية', 'الخصوصية', 'الأمان', 'البيانات', 'التصحيح', 'التلقائي',
    'الاقتراحات', 'السحب', 'الإملاء', 'الصوتي', 'الحافظة', 'النسخ', 'اللصق', 'الإيموجي',
    'أريد', 'أحب', 'أحتاج', 'أفهم', 'أعرف', 'أعتقد', 'أتمنى', 'أرسل', 'رسالة', 'مكالمة',
    'اجتماع', 'موعد', 'تذكير', 'ملاحظة', 'قائمة', 'جديد', 'جديدة', 'سريع', 'سريعة',
    'ذكي', 'ذكية', 'مريح', 'واضح', 'دقيق', 'أفضل', 'أسرع', 'أسهل', 'كثير', 'قليل',
    'سيارة', 'طائرة', 'قهوة', 'شاي', 'ماء', 'طعام', 'غداء', 'عشاء', 'فطور', 'سفر',
    'رحلة', 'مطار', 'فندق', 'صديق', 'صديقي', 'أخي', 'أختي', 'أمي', 'أبي', 'عائلة',
  ],
  en: [
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not', 'on',
    'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they',
    'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there',
    'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
    'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people',
    'hello', 'hey', 'hi', 'morning', 'evening', 'night', 'thanks', 'thank', 'please',
    'sorry', 'welcome', 'great', 'awesome', 'amazing', 'perfect', 'love', 'happy',
    'smart', 'keyboard', 'glass', 'settings', 'typing', 'swipe', 'voice', 'dictation',
    'clipboard', 'emoji', 'search', 'theme', 'dark', 'light', 'language', 'privacy',
    'today', 'tomorrow', 'meeting', 'coffee', 'friend', 'family', 'home', 'office',
  ],
};

export const BIGRAM_SUGGESTIONS: Record<string, string[]> = {
  'السلام': ['عليكم', 'ورحمة', 'للجميع'],
  'عليكم': ['ورحمة', 'السلام', 'جميعا'],
  'ورحمة': ['الله', 'وبركاته'],
  'صباح': ['الخير', 'النور', 'السعادة'],
  'مساء': ['الخير', 'النور', 'الورد'],
  'كيف': ['حالك', 'الحال', 'الأمور'],
  'شكرا': ['جزيلا', 'لك', 'لكم'],
  'شكراً': ['جزيلاً', 'لك', 'لكم'],
  'إن': ['شاء', 'الله', 'كان'],
  'شاء': ['الله', 'تعالى'],
  'لوحة': ['المفاتيح', 'التحكم'],
  'التصحيح': ['التلقائي', 'الذكي'],
  'الإملاء': ['الصوتي', 'الذكي'],
  'الكتابة': ['بالسحب', 'بيد'],
  'thank': ['you', 'goodness', 'god'],
  'good': ['morning', 'night', 'idea'],
  'how': ['are', 'is', 'about'],
};
