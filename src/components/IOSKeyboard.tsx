import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Delete,
  Globe,
  Maximize2,
  Mic,
  MicOff,
  Pin,
  Search,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCENT_COLORS,
  ARABIC_ROWS,
  EMOJI_DATABASE,
  ENGLISH_ROWS,
  FRENCH_ROWS,
  KEY_ALTERNATES,
  KEYBOARD_THEMES,
  LANGUAGE_META,
  NUMBER_ROWS_ARABIC_INDIC,
  NUMBER_ROWS_WESTERN,
  SPANISH_ROWS,
  SYMBOL_ROWS,
} from '../data/dictionaries';
import {
  ClipboardItem,
  EmojiEntry,
  KeyboardSettings,
  LanguageCode,
  LearnedWordEntry,
  PredictionCandidate,
  TextShortcut,
} from '../types/keyboard';
import { playIOSKeySound, triggerHapticFeedback } from '../utils/soundHaptics';
import { decodeSwipePath, getPredictions } from '../utils/textEngine';

interface IOSKeyboardProps {
  text: string;
  onChangeText: (nextText: string) => void;
  settings: KeyboardSettings;
  onUpdateSettings: <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => void;
  shortcuts: TextShortcut[];
  learnedWords: Record<string, LearnedWordEntry>;
  onLearnWord: (word: string, lang: LanguageCode) => void;
  clipboardItems: ClipboardItem[];
  onCopyToClipboard: (text: string) => void;
  onDeleteClipboardItem: (id: string) => void;
  onTogglePinClipboard: (id: string) => void;
  isSensitiveField?: boolean;
  onSubmitReturn?: () => void;
}

type KeyboardLayer = 'letters' | 'numbers' | 'symbols';
type ActiveDrawer = 'none' | 'emoji' | 'clipboard' | 'dictation';

interface SwipePoint {
  x: number;
  y: number;
}

export const IOSKeyboard: React.FC<IOSKeyboardProps> = ({
  text,
  onChangeText,
  settings,
  onUpdateSettings,
  shortcuts,
  learnedWords,
  onLearnWord,
  clipboardItems,
  onCopyToClipboard,
  onDeleteClipboardItem,
  onTogglePinClipboard,
  isSensitiveField = false,
  onSubmitReturn,
}) => {
  const theme = KEYBOARD_THEMES[settings.themeId];
  const accent = ACCENT_COLORS[settings.accentColor];
  const accentHex = theme.isDark ? accent.darkHex : accent.hex;

  const [activeLang, setActiveLang] = useState<LanguageCode>(settings.primaryLanguage);
  const [layer, setLayer] = useState<KeyboardLayer>('letters');
  const [shiftState, setShiftState] = useState<'off' | 'once' | 'caps'>('once');
  const [drawer, setDrawer] = useState<ActiveDrawer>('none');

  // Key preview & long press alternates
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [alternatesOpenFor, setAlternatesOpenFor] = useState<string | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState<number>(0);
  const longPressTimerRef = useRef<number | null>(null);
  const lastShiftTapRef = useRef<number>(0);
  const lastSpaceTapRef = useRef<number>(0);

  // Swipe / Glide state
  const keysAreaRef = useRef<HTMLDivElement>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [swipePoints, setSwipePoints] = useState<SwipePoint[]>([]);
  const swipedKeysRef = useRef<string[]>([]);
  const pointerStartRef = useRef<{ x: number; y: number; key: string } | null>(null);
  const [lastSwipeRange, setLastSwipeRange] = useState<{ start: number; end: number } | null>(null);
  const [swipeCandidates, setSwipeCandidates] = useState<PredictionCandidate[]>([]);

  // Emoji search state
  const [emojiQuery, setEmojiQuery] = useState('');
  const [emojiCategory, setEmojiCategory] = useState<EmojiEntry['category']>('smileys');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(['❤️', '😂', '👍', '🔥', '✨', '🙏', '☕', '🚀']);

  // Dictation state
  const [isListening, setIsListening] = useState(false);
  const [dictationInterim, setDictationInterim] = useState('');
  const [dictationError, setDictationError] = useState<string | null>(null);
  const recognitionRef = useRef<unknown>(null);

  // Sync activeLang if primaryLanguage changes or enabledLanguages removes it
  useEffect(() => {
    if (!settings.enabledLanguages.includes(activeLang)) {
      setActiveLang(settings.enabledLanguages[0] || 'ar');
    }
  }, [settings.enabledLanguages, activeLang]);

  useEffect(() => {
    setActiveLang(settings.primaryLanguage);
  }, [settings.primaryLanguage]);

  // Auto-capitalization check for Latin scripts
  useEffect(() => {
    if (activeLang === 'ar') return;
    if (!settings.autoCapitalization) {
      if (shiftState === 'once') setShiftState('off');
      return;
    }
    if (shiftState === 'caps') return;
    const trimmed = text;
    if (trimmed.length === 0 || /[.!?]\s+$/.test(trimmed) || /\n$/.test(trimmed)) {
      setShiftState('once');
    }
  }, [text, activeLang, settings.autoCapitalization, shiftState]);

  // Extract current word being typed and previous word
  const { currentWord, previousWord, wordStartIdx } = useMemo(() => {
    const match = text.match(/([^\s\n]+)$/);
    const curr = match ? match[1] : '';
    const startIdx = text.length - curr.length;
    const before = text.slice(0, startIdx).trimEnd();
    const prevMatch = before.match(/([^\s\n]+)$/);
    const prev = prevMatch ? prevMatch[1] : '';
    return { currentWord: curr, previousWord: prev, wordStartIdx: startIdx };
  }, [text]);

  // Predictions
  const predictions = useMemo<PredictionCandidate[]>(() => {
    if (!settings.predictiveBar) return [];
    if (isSensitiveField && settings.excludeSensitiveFields) return [];

    if (swipeCandidates.length > 0 && !currentWord) {
      return swipeCandidates;
    }

    return getPredictions({
      currentWord,
      previousWord,
      activeLang,
      enabledLanguages: settings.enabledLanguages,
      simultaneousMultilingual: settings.simultaneousMultilingual,
      smartAutocorrect: settings.smartAutocorrect,
      learnedWords,
      shortcuts,
    });
  }, [
    settings.predictiveBar,
    settings.excludeSensitiveFields,
    settings.enabledLanguages,
    settings.simultaneousMultilingual,
    settings.smartAutocorrect,
    isSensitiveField,
    swipeCandidates,
    currentWord,
    previousWord,
    activeLang,
    learnedWords,
    shortcuts,
  ]);

  const recordLearning = useCallback(
    (word: string, lang: LanguageCode) => {
      if (!settings.learnUserStyle || settings.incognitoMode) return;
      if (isSensitiveField && settings.excludeSensitiveFields) return;
      const cleaned = word.replace(/[.,!?؟،؛:"'()]/g, '').trim();
      if (cleaned.length >= 2) {
        onLearnWord(cleaned, lang);
      }
    },
    [settings.learnUserStyle, settings.incognitoMode, settings.excludeSensitiveFields, isSensitiveField, onLearnWord]
  );

  const triggerFeedback = useCallback(
    (kind: 'char' | 'space' | 'delete' | 'modifier') => {
      playIOSKeySound(settings.keyClickSounds, settings.soundVolume, kind);
      triggerHapticFeedback(settings.hapticFeedback, kind === 'delete' ? 'medium' : 'light');
    },
    [settings.keyClickSounds, settings.soundVolume, settings.hapticFeedback]
  );

  const insertChar = useCallback(
    (char: string) => {
      setSwipeCandidates([]);
      setLastSwipeRange(null);

      let charToInsert = char;
      if (activeLang !== 'ar' && layer === 'letters' && shiftState !== 'off') {
        charToInsert = char.toUpperCase();
        if (shiftState === 'once') {
          setShiftState('off');
        }
      }

      onChangeText(text + charToInsert);
    },
    [activeLang, layer, shiftState, onChangeText, text]
  );

  const handleSpace = useCallback(() => {
    triggerFeedback('space');
    setSwipeCandidates([]);
    setLastSwipeRange(null);

    const now = Date.now();
    // Double-space period shortcut
    if (
      settings.doubleSpacePeriod &&
      now - lastSpaceTapRef.current < 320 &&
      text.endsWith(' ') &&
      text.trim().length > 0 &&
      !/[.!?؟]$/.test(text.trim())
    ) {
      lastSpaceTapRef.current = 0;
      const trimmedEnd = text.slice(0, -1);
      onChangeText(trimmedEnd + '. ');
      return;
    }
    lastSpaceTapRef.current = now;

    if (currentWord) {
      // Check text replacement shortcut
      const shortcut = shortcuts.find(
        (s) => s.trigger.toLowerCase() === currentWord.toLowerCase()
      );
      if (shortcut) {
        onChangeText(text.slice(0, wordStartIdx) + shortcut.replacement + ' ');
        return;
      }

      // Check smart autocorrect candidate
      if (settings.smartAutocorrect && !(isSensitiveField && settings.excludeSensitiveFields)) {
        const autoCand = predictions.find(
          (p) => p.type === 'autocorrect' || p.type === 'shortcut'
        );
        if (autoCand && autoCand.text.toLowerCase() !== currentWord.toLowerCase()) {
          onChangeText(text.slice(0, wordStartIdx) + autoCand.text + ' ');
          recordLearning(autoCand.text, autoCand.lang);
          return;
        }
      }

      recordLearning(currentWord, activeLang);
    }

    onChangeText(text + ' ');
  }, [
    triggerFeedback,
    settings.doubleSpacePeriod,
    settings.smartAutocorrect,
    settings.excludeSensitiveFields,
    isSensitiveField,
    text,
    onChangeText,
    currentWord,
    shortcuts,
    wordStartIdx,
    predictions,
    recordLearning,
    activeLang,
  ]);

  const handleBackspace = useCallback(() => {
    triggerFeedback('delete');
    setSwipeCandidates([]);
    if (!text) return;

    // If user just swiped a word, backspace deletes the whole swiped word cleanly like iOS!
    if (lastSwipeRange && text.length === lastSwipeRange.end) {
      onChangeText(text.slice(0, lastSwipeRange.start));
      setLastSwipeRange(null);
      return;
    }
    setLastSwipeRange(null);

    // Handle multi-codepoint emoji deletion safely
    const chars = Array.from(text);
    chars.pop();
    onChangeText(chars.join(''));
  }, [triggerFeedback, text, lastSwipeRange, onChangeText]);

  const handleReturn = useCallback(() => {
    triggerFeedback('modifier');
    if (currentWord) {
      recordLearning(currentWord, activeLang);
    }
    if (onSubmitReturn) {
      onSubmitReturn();
    } else {
      onChangeText(text + '\n');
    }
  }, [triggerFeedback, currentWord, recordLearning, activeLang, onSubmitReturn, onChangeText, text]);

  const handleSelectPrediction = (cand: PredictionCandidate) => {
    triggerFeedback('modifier');
    // Swapping last swiped word
    if (swipeCandidates.length > 0 && lastSwipeRange && !currentWord) {
      const replacement = cand.text + ' ';
      const prefix = text.slice(0, lastSwipeRange.start);
      onChangeText(prefix + replacement);
      setLastSwipeRange({ start: lastSwipeRange.start, end: prefix.length + replacement.length });
      recordLearning(cand.text, cand.lang);
      return;
    }

    if (currentWord) {
      onChangeText(text.slice(0, wordStartIdx) + cand.text + ' ');
      recordLearning(cand.text, cand.lang);
    } else {
      const needsSpace = text.length > 0 && !/[\s\n]$/.test(text);
      onChangeText(text + (needsSpace ? ' ' : '') + cand.text + ' ');
      recordLearning(cand.text, cand.lang);
    }
  };

  const handleCycleLanguage = () => {
    triggerFeedback('modifier');
    if (settings.enabledLanguages.length <= 1) return;
    const idx = settings.enabledLanguages.indexOf(activeLang);
    const next = settings.enabledLanguages[(idx + 1) % settings.enabledLanguages.length];
    setActiveLang(next);
    setLayer('letters');
  };

  const handleShiftPress = () => {
    triggerFeedback('modifier');
    const now = Date.now();
    if (now - lastShiftTapRef.current < 300) {
      setShiftState('caps');
      lastShiftTapRef.current = 0;
    } else {
      setShiftState((prev) => (prev === 'off' ? 'once' : 'off'));
      lastShiftTapRef.current = now;
    }
  };

  // Voice Dictation logic
  const stopDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        (recognitionRef.current as { stop: () => void }).stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setDictationInterim('');
  }, []);

  const startDictation = useCallback(() => {
    if (!settings.voiceDictation) return;
    triggerFeedback('modifier');
    setDrawer('dictation');
    setDictationError(null);
    setDictationInterim('');

    const SpeechRecognitionClass =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setDictationError('المتصفح الحالي لا يدعم الإملاء الصوتي المباشر، يمكنك تجربة جملة جاهزة أدناه.');
      setIsListening(false);
      return;
    }

    try {
      const rec = new SpeechRecognitionClass() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: {
          resultIndex: number;
          results: Array<{ isFinal: boolean; 0: { transcript: string } }>;
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      rec.lang =
        activeLang === 'ar'
          ? 'ar-SA'
          : activeLang === 'fr'
          ? 'fr-FR'
          : activeLang === 'es'
          ? 'es-ES'
          : 'en-US';
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalStr += res[0].transcript;
          } else {
            interimStr += res[0].transcript;
          }
        }
        setDictationInterim(interimStr);
        if (finalStr) {
          const prefix = text.length > 0 && !/[\s\n]$/.test(text) ? ' ' : '';
          onChangeText(text + prefix + finalStr.trim() + ' ');
        }
      };

      rec.onerror = () => {
        setDictationError('تعذّر الوصول للميكروفون. تأكد من منح الإذن أو جرّب عبارة سريعة أدناه.');
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setDictationError('تعذّر تشغيل الإملاء الصوتي. جرّب عبارة سريعة أدناه.');
      setIsListening(false);
    }
  }, [settings.voiceDictation, triggerFeedback, activeLang, text, onChangeText]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          (recognitionRef.current as { stop: () => void }).stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Pointer handlers for key tap, popup preview, long-press alternates, and Swipe/Glide typing
  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleKeyPointerDown = (char: string, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);

    setPressedKey(char);
    setAlternatesOpenFor(null);
    setSelectedAltIndex(0);
    triggerFeedback('char');

    const rect = keysAreaRef.current?.getBoundingClientRect();
    if (rect) {
      pointerStartRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        key: char,
      };
      swipedKeysRef.current = [char];
    }

    clearLongPress();
    const alts = KEY_ALTERNATES[char.toLowerCase()];
    if (alts && alts.length > 0) {
      longPressTimerRef.current = window.setTimeout(() => {
        setAlternatesOpenFor(char);
        triggerHapticFeedback(settings.hapticFeedback, 'medium');
      }, 360);
    }
  };

  const handleKeysAreaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current || !keysAreaRef.current) return;
    const rect = keysAreaRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;

    // If alternate accent menu is open, let user slide across accents
    if (alternatesOpenFor) {
      const alts = KEY_ALTERNATES[alternatesOpenFor.toLowerCase()] || [];
      if (alts.length > 0) {
        const dx = relX - pointerStartRef.current.x;
        const idx = Math.max(0, Math.min(alts.length - 1, Math.floor((dx + 16) / 32)));
        setSelectedAltIndex(idx);
      }
      return;
    }

    if (!settings.swipeTyping || layer !== 'letters') return;

    const distFromStart = Math.hypot(
      relX - pointerStartRef.current.x,
      relY - pointerStartRef.current.y
    );

    if (distFromStart > 18) {
      clearLongPress();
      if (!isSwiping) {
        setIsSwiping(true);
        setPressedKey(null);
        setSwipePoints([
          { x: pointerStartRef.current.x, y: pointerStartRef.current.y },
          { x: relX, y: relY },
        ]);
      } else {
        setSwipePoints((prev) => [...prev.slice(-45), { x: relX, y: relY }]);
      }

      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const keyAttr = el?.closest('[data-key-char]')?.getAttribute('data-key-char');
      if (keyAttr) {
        const last = swipedKeysRef.current[swipedKeysRef.current.length - 1];
        if (last !== keyAttr) {
          swipedKeysRef.current.push(keyAttr);
        }
      }
    }
  };

  const handleKeysAreaPointerUp = () => {
    clearLongPress();

    if (alternatesOpenFor) {
      const alts = KEY_ALTERNATES[alternatesOpenFor.toLowerCase()];
      const chosen = alts?.[selectedAltIndex] || alternatesOpenFor;
      insertChar(chosen);
      setAlternatesOpenFor(null);
      setPressedKey(null);
      pointerStartRef.current = null;
      return;
    }

    if (isSwiping) {
      const matches = decodeSwipePath({
        swipedKeys: swipedKeysRef.current,
        activeLang,
        enabledLanguages: settings.enabledLanguages,
        simultaneousMultilingual: settings.simultaneousMultilingual,
        learnedWords,
      });

      if (matches.length > 0) {
        const best = matches[0];
        const needsSpace = text.length > 0 && !/[\s\n]$/.test(text);
        const start = text.length + (needsSpace ? 1 : 0);
        const insertion = (needsSpace ? ' ' : '') + best.text + ' ';
        const nextText = text + insertion;
        onChangeText(nextText);
        setLastSwipeRange({ start, end: nextText.length });
        setSwipeCandidates(matches);
        recordLearning(best.text, best.lang);
        playIOSKeySound(settings.keyClickSounds, settings.soundVolume, 'space');
      }

      setIsSwiping(false);
      setSwipePoints([]);
      swipedKeysRef.current = [];
      pointerStartRef.current = null;
      setPressedKey(null);
      return;
    }

    if (pressedKey) {
      insertChar(pressedKey);
    }
    setPressedKey(null);
    pointerStartRef.current = null;
  };

  // Current rows based on language & layer
  const letterRows = useMemo(() => {
    if (layer === 'numbers') {
      return settings.numeralStyle === 'arabic-indic'
        ? NUMBER_ROWS_ARABIC_INDIC
        : NUMBER_ROWS_WESTERN;
    }
    if (layer === 'symbols') {
      return SYMBOL_ROWS;
    }
    switch (activeLang) {
      case 'ar':
        return ARABIC_ROWS;
      case 'fr':
        return FRENCH_ROWS;
      case 'es':
        return SPANISH_ROWS;
      default:
        return ENGLISH_ROWS;
    }
  }, [layer, activeLang, settings.numeralStyle]);

  const optionalNumRow = useMemo(() => {
    if (!settings.showNumberRow || layer !== 'letters') return null;
    return settings.numeralStyle === 'arabic-indic'
      ? NUMBER_ROWS_ARABIC_INDIC[0]
      : NUMBER_ROWS_WESTERN[0];
  }, [settings.showNumberRow, layer, settings.numeralStyle]);

  // Filtered emojis
  const filteredEmojis = useMemo(() => {
    const q = emojiQuery.trim().toLowerCase();
    if (q) {
      return EMOJI_DATABASE.filter(
        (e) =>
          e.nameAr.includes(q) ||
          e.nameEn.toLowerCase().includes(q) ||
          e.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }
    if (emojiCategory === 'recent') {
      return recentEmojis
        .map((ch) => EMOJI_DATABASE.find((e) => e.char === ch))
        .filter((x): x is EmojiEntry => Boolean(x));
    }
    return EMOJI_DATABASE.filter((e) => e.category === emojiCategory);
  }, [emojiQuery, emojiCategory, recentEmojis]);

  const handleSelectEmoji = (emoji: string) => {
    triggerFeedback('char');
    onChangeText(text + emoji);
    setRecentEmojis((prev) => [emoji, ...prev.filter((e) => e !== emoji)].slice(0, 16));
  };

  // Scaling math matching native iOS key proportions
  const scale = settings.customHeightScale;
  const keyHeightPx = Math.round(42 * scale);
  const rowGapPx = Math.round(10 * scale);

  // Build SVG path string for swipe trail
  const swipePathD = useMemo(() => {
    if (swipePoints.length < 2) return '';
    return swipePoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [swipePoints]);

  const langMeta = LANGUAGE_META[activeLang];
  const isArabicLayout = activeLang === 'ar' && layer === 'letters';
  const showShiftKey = layer !== 'letters' || activeLang !== 'ar';

  return (
    <div
      dir="ltr"
      className="ios-keyboard-font relative w-full select-none overflow-visible transition-colors duration-150"
      style={{ backgroundColor: theme.backdrop }}
    >
      {/* Predictive Text Bar (iOS 3-slot strip) */}
      {settings.predictiveBar && drawer === 'none' && (
        <div
          className="flex h-[42px] items-center border-b px-1"
          style={{
            backgroundColor: theme.predictiveBg,
            borderColor: theme.predictiveDivider,
          }}
        >
          {predictions.map((cand, idx) => {
            const isCenterAutocorrect =
              idx === 1 && (cand.type === 'autocorrect' || cand.type === 'shortcut');
            return (
              <React.Fragment key={`${cand.text}-${idx}`}>
                {idx > 0 && (
                  <div
                    className="h-5 w-[1px] shrink-0"
                    style={{ backgroundColor: theme.predictiveDivider }}
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleSelectPrediction(cand)}
                  dir="auto"
                  className="flex h-full flex-1 items-center justify-center truncate px-2 text-[15px] transition-colors active:opacity-60"
                  style={{
                    color: isCenterAutocorrect ? accentHex : theme.keyText,
                    fontWeight: isCenterAutocorrect || cand.type === 'exact' ? 600 : 400,
                  }}
                >
                  <span className="truncate">
                    {cand.isOriginalQuote ? `"${cand.text}"` : cand.text}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Main Keyboard Area with optional One-Handed Mode gutter */}
      <div className="flex w-full items-stretch">
        {/* Left gutter if right-handed mode is active */}
        {settings.oneHandedMode === 'right' && drawer === 'none' && (
          <div className="flex w-[16%] shrink-0 flex-col items-center justify-center gap-4 px-1">
            <button
              type="button"
              onClick={() => onUpdateSettings('oneHandedMode', 'off')}
              title="العودة للعرض الكامل"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
              style={{ color: theme.specialKeyText }}
            >
              <Maximize2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings('oneHandedMode', 'left')}
              title="نقل لليسار"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
              style={{ color: theme.specialKeyText }}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          </div>
        )}

        {/* Active Keyboard Content (Letters / Emoji Search / Clipboard / Dictation) */}
        <div
          className={
            settings.oneHandedMode !== 'off' && drawer === 'none' ? 'w-[84%]' : 'w-full'
          }
        >
          {/* DRAWER: EMOJI SEARCH */}
          {drawer === 'emoji' && (
            <div
              dir="rtl"
              className="flex flex-col px-2.5 pt-2 pb-1"
              style={{
                backgroundColor: theme.drawerBg,
                height: `${Math.round((keyHeightPx * 4 + rowGapPx * 3 + 22))}px`,
              }}
            >
              <div className="mb-2 flex items-center gap-2">
                <div
                  className="flex flex-1 items-center gap-2 rounded-[10px] px-2.5 py-1.5"
                  style={{ backgroundColor: theme.drawerCardBg }}
                >
                  <Search className="h-4 w-4 shrink-0 opacity-50" style={{ color: theme.keyText }} />
                  <input
                    type="text"
                    value={emojiQuery}
                    onChange={(e) => setEmojiQuery(e.target.value)}
                    placeholder="بحث عن إيموجي (قلب، قهوة، love...)"
                    className="w-full bg-transparent text-[14px] focus:outline-none"
                    style={{ color: theme.keyText }}
                    autoFocus
                  />
                  {emojiQuery && (
                    <button
                      type="button"
                      onClick={() => setEmojiQuery('')}
                      className="opacity-60 hover:opacity-100"
                      style={{ color: theme.keyText }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer('none')}
                  className="rounded-[8px] px-3 py-1.5 text-[13px] font-medium"
                  style={{
                    backgroundColor: theme.specialKeyBg,
                    color: theme.specialKeyText,
                  }}
                >
                  تم
                </button>
              </div>

              <div className="ios-scroll flex-1 overflow-y-auto">
                {filteredEmojis.length === 0 ? (
                  <div
                    className="flex h-full items-center justify-center text-[13px] opacity-60"
                    style={{ color: theme.keyText }}
                  >
                    لا توجد نتائج مطابقة لـ "{emojiQuery}"
                  </div>
                ) : (
                  <div className="grid grid-cols-8 gap-1">
                    {filteredEmojis.map((em) => (
                      <button
                        key={em.char}
                        type="button"
                        onClick={() => handleSelectEmoji(em.char)}
                        title={em.nameAr}
                        className="flex h-9 items-center justify-center rounded-lg text-[24px] transition-transform active:scale-125"
                      >
                        {em.char}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Tabs */}
              <div className="mt-1 flex items-center justify-between border-t pt-1" style={{ borderColor: theme.predictiveDivider }}>
                <button
                  type="button"
                  onClick={() => setDrawer('none')}
                  className="rounded-md px-2 py-1 text-[12px] font-semibold"
                  style={{ color: theme.specialKeyText }}
                >
                  {activeLang === 'ar' ? 'أ ب ج' : 'ABC'}
                </button>
                <div className="flex items-center gap-1">
                  {(
                    [
                      ['recent', '🕒'],
                      ['smileys', '😀'],
                      ['hearts', '❤️'],
                      ['nature', '🌿'],
                      ['food', '☕'],
                      ['travel', '✈️'],
                      ['objects', '📱'],
                    ] as Array<[EmojiEntry['category'], string]>
                  ).map(([cat, icon]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setEmojiQuery('');
                        setEmojiCategory(cat);
                      }}
                      className={`rounded-md px-1.5 py-0.5 text-[15px] transition-colors ${
                        emojiCategory === cat && !emojiQuery ? 'bg-black/10 dark:bg-white/15' : 'opacity-65'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="rounded-md p-1.5"
                  style={{ color: theme.specialKeyText }}
                  aria-label="حذف"
                >
                  <Delete className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* DRAWER: CLIPBOARD HISTORY */}
          {drawer === 'clipboard' && (
            <div
              dir="rtl"
              className="flex flex-col px-2.5 pt-2 pb-1.5"
              style={{
                backgroundColor: theme.drawerBg,
                height: `${Math.round((keyHeightPx * 4 + rowGapPx * 3 + 22))}px`,
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold" style={{ color: theme.keyText }}>
                    سجل الحافظة
                  </span>
                  {!settings.clipboardHistoryEnabled && (
                    <span className="text-[11px] text-[#FF3B30]">(متوقفة من الإعدادات)</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {text.trim() && settings.clipboardHistoryEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        onCopyToClipboard(text.trim());
                        triggerFeedback('modifier');
                      }}
                      className="rounded-[8px] px-2.5 py-1 text-[12px] font-medium text-white"
                      style={{ backgroundColor: accentHex }}
                    >
                      + نسخ النص الحالي
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="rounded-[8px] px-2.5 py-1 text-[12px] font-medium"
                    style={{
                      backgroundColor: theme.specialKeyBg,
                      color: theme.specialKeyText,
                    }}
                  >
                    عودة للكيبورد
                  </button>
                </div>
              </div>

              <div className="ios-scroll flex-1 space-y-1.5 overflow-y-auto">
                {clipboardItems.length === 0 ? (
                  <div
                    className="flex h-full flex-col items-center justify-center text-center text-[13px] opacity-65"
                    style={{ color: theme.keyText }}
                  >
                    <ClipboardList className="mb-1.5 h-6 w-6 opacity-60" />
                    <span>الحافظة فارغة. انسخ أي نص ليظهر هنا للّصق السريع.</span>
                  </div>
                ) : (
                  clipboardItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] px-3 py-2"
                      style={{ backgroundColor: theme.drawerCardBg }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerFeedback('modifier');
                          const needsSpace = text.length > 0 && !/[\s\n]$/.test(text);
                          onChangeText(text + (needsSpace ? ' ' : '') + item.text);
                          setDrawer('none');
                        }}
                        className="min-w-0 flex-1 text-right text-[13.5px]"
                        style={{ color: theme.keyText }}
                      >
                        <p className="truncate">{item.text}</p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onTogglePinClipboard(item.id)}
                          className={`rounded-md p-1.5 transition-colors ${
                            item.pinned ? 'opacity-100' : 'opacity-40 hover:opacity-80'
                          }`}
                          style={{ color: item.pinned ? accentHex : theme.keyText }}
                          aria-label="تثبيت"
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClipboardItem(item.id)}
                          className="rounded-md p-1.5 text-[#FF3B30] opacity-75 hover:opacity-100"
                          aria-label="حذف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* DRAWER: VOICE DICTATION */}
          {drawer === 'dictation' && (
            <div
              dir="rtl"
              className="flex flex-col items-center justify-between px-4 py-3"
              style={{
                backgroundColor: theme.drawerBg,
                height: `${Math.round((keyHeightPx * 4 + rowGapPx * 3 + 22))}px`,
              }}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-[13px] font-medium" style={{ color: theme.keyText }}>
                  الإملاء الصوتي ({langMeta.nameAr})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopDictation();
                    setDrawer('none');
                  }}
                  className="rounded-[8px] px-3 py-1 text-[13px] font-medium"
                  style={{
                    backgroundColor: theme.specialKeyBg,
                    color: theme.specialKeyText,
                  }}
                >
                  إغلاق
                </button>
              </div>

              <div className="flex flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  onClick={() => (isListening ? stopDictation() : startDictation())}
                  className="relative flex h-14 w-14 items-center justify-center rounded-full text-white shadow-md transition-transform active:scale-95"
                  style={{ backgroundColor: isListening ? '#FF3B30' : accentHex }}
                >
                  {isListening ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
                </button>
                <p className="text-[13px] font-medium" style={{ color: theme.keyText }}>
                  {isListening
                    ? dictationInterim || 'جاري الاستماع... تحدث الآن'
                    : dictationError || 'اضغط على الميكروفون للبدء'}
                </p>
              </div>

              {/* Quick fallback dictation samples for environments without microphone */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {(activeLang === 'ar'
                  ? ['مرحباً كيف حالك اليوم؟', 'سأصل خلال عشر دقائق', 'شكراً لتعاونكم']
                  : ['Hello, how is everything going?', 'On my way right now', 'Meeting starts at ten']
                ).map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      triggerFeedback('modifier');
                      const prefix = text.length > 0 && !/[\s\n]$/.test(text) ? ' ' : '';
                      onChangeText(text + prefix + sample + ' ');
                    }}
                    className="rounded-lg px-2.5 py-1 text-[11.5px] transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: theme.drawerCardBg,
                      color: theme.keyText,
                    }}
                  >
                    + "{sample}"
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* MAIN KEYBOARD KEYS */}
          {drawer === 'none' && (
            <div
              ref={keysAreaRef}
              onPointerMove={handleKeysAreaPointerMove}
              onPointerUp={handleKeysAreaPointerUp}
              onPointerCancel={handleKeysAreaPointerUp}
              className="relative px-[3px] pt-[8px] pb-[4px]"
              style={{ touchAction: 'none' }}
            >
              {/* Swipe / Glide SVG Trail Overlay */}
              {isSwiping && swipePathD && (
                <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
                  <path
                    d={swipePathD}
                    fill="none"
                    stroke={accentHex}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                  <path
                    d={swipePathD}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.6"
                  />
                </svg>
              )}

              <div className="flex flex-col" style={{ gap: `${rowGapPx}px` }}>
                {/* Optional Number Row */}
                {optionalNumRow && (
                  <div className="flex items-center justify-center gap-[4px]">
                    {optionalNumRow.map((numChar) => (
                      <button
                        key={numChar}
                        type="button"
                        data-key-char={numChar}
                        onPointerDown={(e) => handleKeyPointerDown(numChar, e)}
                        style={{
                          height: `${Math.round(keyHeightPx * 0.78)}px`,
                          backgroundColor: pressedKey === numChar ? theme.keyActiveBg : theme.keyBg,
                          color: theme.keyText,
                          boxShadow: theme.keyShadow,
                        }}
                        className="relative flex flex-1 items-center justify-center rounded-[5px] text-[15px] font-normal tabular-nums"
                      >
                        {numChar}
                      </button>
                    ))}
                  </div>
                )}

                {/* Row 1 */}
                <div
                  className={`flex items-center justify-center ${
                    isArabicLayout ? 'gap-[3px]' : 'gap-[5px]'
                  }`}
                >
                  {letterRows[0].map((ch) => {
                    const display =
                      activeLang !== 'ar' && layer === 'letters' && shiftState !== 'off'
                        ? ch.toUpperCase()
                        : ch;
                    const isPressed = pressedKey === ch;
                    const showPopup = settings.keyPopupPreview && isPressed && !isSwiping;
                    const alts = KEY_ALTERNATES[ch.toLowerCase()];

                    return (
                      <button
                        key={ch}
                        type="button"
                        data-key-char={ch}
                        onPointerDown={(e) => handleKeyPointerDown(ch, e)}
                        style={{
                          height: `${keyHeightPx}px`,
                          backgroundColor: isPressed ? theme.keyActiveBg : theme.keyBg,
                          color: theme.keyText,
                          boxShadow: theme.keyShadow,
                        }}
                        className={`relative flex flex-1 items-center justify-center rounded-[5px] font-normal transition-colors duration-75 ${
                          isArabicLayout ? 'text-[19px]' : 'text-[22px]'
                        }`}
                      >
                        {display}

                        {/* Native iOS Key Popup Preview */}
                        {showPopup && !alternatesOpenFor && (
                          <div
                            className="pointer-events-none absolute -top-[52px] left-1/2 z-40 flex h-[52px] w-[44px] -translate-x-1/2 items-center justify-center rounded-[8px] border text-[28px] shadow-[0_3px_10px_rgba(0,0,0,0.22)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              color: theme.popupText,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {display}
                          </div>
                        )}

                        {/* Long-press Alternate Characters Bar */}
                        {alternatesOpenFor === ch && alts && (
                          <div
                            className="absolute -top-[52px] left-1/2 z-50 flex h-[48px] -translate-x-1/2 items-center gap-1 rounded-[10px] border px-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.25)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {alts.map((alt, aIdx) => (
                              <span
                                key={alt}
                                className="flex h-9 w-8 items-center justify-center rounded-[6px] text-[20px] font-medium"
                                style={{
                                  backgroundColor:
                                    selectedAltIndex === aIdx ? accentHex : 'transparent',
                                  color: selectedAltIndex === aIdx ? '#FFFFFF' : theme.popupText,
                                }}
                              >
                                {alt}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Row 2 (Authentic half-key inset on 9-key English QWERTY) */}
                <div
                  className={`flex items-center justify-center ${
                    isArabicLayout
                      ? 'gap-[3.5px]'
                      : letterRows[1].length === 9
                      ? 'gap-[5px] px-[18px]'
                      : 'gap-[5px]'
                  }`}
                >
                  {letterRows[1].map((ch) => {
                    const display =
                      activeLang !== 'ar' && layer === 'letters' && shiftState !== 'off'
                        ? ch.toUpperCase()
                        : ch;
                    const isPressed = pressedKey === ch;
                    const showPopup = settings.keyPopupPreview && isPressed && !isSwiping;
                    const alts = KEY_ALTERNATES[ch.toLowerCase()];

                    return (
                      <button
                        key={ch}
                        type="button"
                        data-key-char={ch}
                        onPointerDown={(e) => handleKeyPointerDown(ch, e)}
                        style={{
                          height: `${keyHeightPx}px`,
                          backgroundColor: isPressed ? theme.keyActiveBg : theme.keyBg,
                          color: theme.keyText,
                          boxShadow: theme.keyShadow,
                        }}
                        className={`relative flex flex-1 items-center justify-center rounded-[5px] font-normal transition-colors duration-75 ${
                          isArabicLayout ? 'text-[19px]' : 'text-[22px]'
                        }`}
                      >
                        {display}

                        {showPopup && !alternatesOpenFor && (
                          <div
                            className="pointer-events-none absolute -top-[52px] left-1/2 z-40 flex h-[52px] w-[44px] -translate-x-1/2 items-center justify-center rounded-[8px] border text-[28px] shadow-[0_3px_10px_rgba(0,0,0,0.22)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              color: theme.popupText,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {display}
                          </div>
                        )}

                        {alternatesOpenFor === ch && alts && (
                          <div
                            className="absolute -top-[52px] left-1/2 z-50 flex h-[48px] -translate-x-1/2 items-center gap-1 rounded-[10px] border px-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.25)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {alts.map((alt, aIdx) => (
                              <span
                                key={alt}
                                className="flex h-9 w-8 items-center justify-center rounded-[6px] text-[20px] font-medium"
                                style={{
                                  backgroundColor:
                                    selectedAltIndex === aIdx ? accentHex : 'transparent',
                                  color: selectedAltIndex === aIdx ? '#FFFFFF' : theme.popupText,
                                }}
                              >
                                {alt}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Row 3 */}
                <div
                  className={`flex items-center justify-center ${
                    isArabicLayout ? 'gap-[3.5px]' : 'gap-[5px]'
                  }`}
                >
                  {/* Shift / Symbol Sub-layer Key */}
                  {showShiftKey && (
                    <button
                      type="button"
                      onClick={() => {
                        if (layer === 'letters') {
                          handleShiftPress();
                        } else {
                          triggerFeedback('modifier');
                          setLayer(layer === 'numbers' ? 'symbols' : 'numbers');
                        }
                      }}
                      style={{
                        height: `${keyHeightPx}px`,
                        backgroundColor:
                          layer === 'letters' && shiftState !== 'off'
                            ? theme.keyBg
                            : theme.specialKeyBg,
                        color:
                          layer === 'letters' && shiftState !== 'off'
                            ? theme.keyText
                            : theme.specialKeyText,
                        boxShadow: theme.keyShadow,
                      }}
                      className="mr-[3px] flex w-[42px] shrink-0 items-center justify-center rounded-[5px] text-[14px] font-medium active:opacity-75"
                      aria-label="Shift"
                    >
                      {layer === 'letters' ? (
                        <div className="flex flex-col items-center">
                          <ArrowUp
                            className="h-[19px] w-[19px]"
                            strokeWidth={2.2}
                            fill={shiftState !== 'off' ? 'currentColor' : 'none'}
                          />
                          {shiftState === 'caps' && (
                            <span className="mt-[1px] h-[2px] w-3 rounded-full bg-current" />
                          )}
                        </div>
                      ) : layer === 'numbers' ? (
                        '#+= '
                      ) : (
                        '123'
                      )}
                    </button>
                  )}

                  {/* Row 3 Characters */}
                  {letterRows[2].map((ch) => {
                    const display =
                      activeLang !== 'ar' && layer === 'letters' && shiftState !== 'off'
                        ? ch.toUpperCase()
                        : ch;
                    const isPressed = pressedKey === ch;
                    const showPopup = settings.keyPopupPreview && isPressed && !isSwiping;
                    const alts = KEY_ALTERNATES[ch.toLowerCase()];

                    return (
                      <button
                        key={ch}
                        type="button"
                        data-key-char={ch}
                        onPointerDown={(e) => handleKeyPointerDown(ch, e)}
                        style={{
                          height: `${keyHeightPx}px`,
                          backgroundColor: isPressed ? theme.keyActiveBg : theme.keyBg,
                          color: theme.keyText,
                          boxShadow: theme.keyShadow,
                        }}
                        className={`relative flex flex-1 items-center justify-center rounded-[5px] font-normal transition-colors duration-75 ${
                          isArabicLayout ? 'text-[18px]' : 'text-[22px]'
                        }`}
                      >
                        {display}

                        {showPopup && !alternatesOpenFor && (
                          <div
                            className="pointer-events-none absolute -top-[52px] left-1/2 z-40 flex h-[52px] w-[44px] -translate-x-1/2 items-center justify-center rounded-[8px] border text-[28px] shadow-[0_3px_10px_rgba(0,0,0,0.22)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              color: theme.popupText,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {display}
                          </div>
                        )}

                        {alternatesOpenFor === ch && alts && (
                          <div
                            className="absolute -top-[52px] left-1/2 z-50 flex h-[48px] -translate-x-1/2 items-center gap-1 rounded-[10px] border px-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.25)]"
                            style={{
                              backgroundColor: theme.popupBg,
                              borderColor: theme.popupBorder,
                            }}
                          >
                            {alts.map((alt, aIdx) => (
                              <span
                                key={alt}
                                className="flex h-9 w-8 items-center justify-center rounded-[6px] text-[20px] font-medium"
                                style={{
                                  backgroundColor:
                                    selectedAltIndex === aIdx ? accentHex : 'transparent',
                                  color: selectedAltIndex === aIdx ? '#FFFFFF' : theme.popupText,
                                }}
                              >
                                {alt}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {/* Backspace Key */}
                  <button
                    type="button"
                    onClick={handleBackspace}
                    style={{
                      height: `${keyHeightPx}px`,
                      backgroundColor: theme.specialKeyBg,
                      color: theme.specialKeyText,
                      boxShadow: theme.keyShadow,
                    }}
                    className="ml-[3px] flex w-[40px] shrink-0 items-center justify-center rounded-[5px] active:bg-white active:text-black"
                    aria-label="حذف"
                  >
                    <Delete className="h-[19px] w-[19px]" strokeWidth={1.9} />
                  </button>
                </div>

                {/* Row 4: [123] [Emoji] [Space] [Return] */}
                <div className="flex items-center gap-[5px]">
                  <button
                    type="button"
                    onClick={() => {
                      triggerFeedback('modifier');
                      setLayer((prev) => (prev === 'letters' ? 'numbers' : 'letters'));
                    }}
                    style={{
                      height: `${keyHeightPx}px`,
                      backgroundColor: theme.specialKeyBg,
                      color: theme.specialKeyText,
                      boxShadow: theme.keyShadow,
                    }}
                    className="flex w-[46px] shrink-0 items-center justify-center rounded-[5px] text-[15px] font-normal active:opacity-75"
                  >
                    {layer === 'letters'
                      ? activeLang === 'ar'
                        ? '١٢٣'
                        : '123'
                      : activeLang === 'ar'
                      ? 'أ ب ج'
                      : 'ABC'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerFeedback('modifier');
                      setDrawer('emoji');
                    }}
                    style={{
                      height: `${keyHeightPx}px`,
                      backgroundColor: theme.specialKeyBg,
                      color: theme.specialKeyText,
                      boxShadow: theme.keyShadow,
                    }}
                    className="flex w-[40px] shrink-0 items-center justify-center rounded-[5px] active:opacity-75"
                    aria-label="الإيموجي والبحث"
                  >
                    <Smile className="h-[20px] w-[20px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={handleSpace}
                    style={{
                      height: `${keyHeightPx}px`,
                      backgroundColor: theme.keyBg,
                      color: theme.keyText,
                      boxShadow: theme.keyShadow,
                    }}
                    className="flex flex-1 items-center justify-center rounded-[5px] text-[15px] font-normal active:opacity-75"
                  >
                    <span>{langMeta.spaceLabel}</span>
                    {settings.simultaneousMultilingual &&
                      settings.enabledLanguages.length > 1 && (
                        <span className="ml-1.5 text-[10px] opacity-45">
                          ({settings.enabledLanguages.map((l) => l.toUpperCase()).join('·')})
                        </span>
                      )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReturn}
                    style={{
                      height: `${keyHeightPx}px`,
                      backgroundColor: text.trim().length > 0 ? accentHex : theme.specialKeyBg,
                      color: text.trim().length > 0 ? '#FFFFFF' : theme.specialKeyText,
                      boxShadow: theme.keyShadow,
                    }}
                    className="flex w-[86px] shrink-0 items-center justify-center rounded-[5px] text-[15px] font-medium transition-colors active:opacity-80"
                  >
                    {langMeta.returnLabel}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right gutter if left-handed mode is active */}
        {settings.oneHandedMode === 'left' && drawer === 'none' && (
          <div className="flex w-[16%] shrink-0 flex-col items-center justify-center gap-4 px-1">
            <button
              type="button"
              onClick={() => onUpdateSettings('oneHandedMode', 'off')}
              title="العودة للعرض الكامل"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
              style={{ color: theme.specialKeyText }}
            >
              <Maximize2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings('oneHandedMode', 'right')}
              title="نقل لليمين"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
              style={{ color: theme.specialKeyText }}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        )}
      </div>

      {/* iPhone X+ Safe Area Bottom Bar (Globe + Clipboard | Home Indicator | Dictation Mic) */}
      <div className="flex h-[48px] items-center justify-between px-4 pt-1 pb-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCycleLanguage}
            title="تبديل اللغة"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity active:opacity-50"
            style={{ color: theme.specialKeyText }}
            aria-label="تبديل اللغة"
          >
            <Globe className="h-[22px] w-[22px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerFeedback('modifier');
              setDrawer((prev) => (prev === 'clipboard' ? 'none' : 'clipboard'));
            }}
            title="الحافظة"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity active:opacity-50"
            style={{
              color: drawer === 'clipboard' ? accentHex : theme.specialKeyText,
            }}
            aria-label="الحافظة"
          >
            <ClipboardList className="h-[20px] w-[20px]" strokeWidth={1.7} />
          </button>
        </div>

        {/* Classic iPhone Home Indicator */}
        <div
          className="h-[5px] w-[128px] rounded-full opacity-30"
          style={{ backgroundColor: theme.keyText }}
        />

        <div className="flex items-center gap-2">
          {settings.voiceDictation ? (
            <button
              type="button"
              onClick={() => {
                if (drawer === 'dictation') {
                  stopDictation();
                  setDrawer('none');
                } else {
                  startDictation();
                }
              }}
              title="الإملاء الصوتي"
              className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity active:opacity-50"
              style={{
                color: isListening || drawer === 'dictation' ? '#FF3B30' : theme.specialKeyText,
              }}
              aria-label="الإملاء الصوتي"
            >
              <Mic className="h-[22px] w-[22px]" strokeWidth={1.7} />
            </button>
          ) : (
            <div className="w-9" />
          )}
        </div>
      </div>
    </div>
  );
};
