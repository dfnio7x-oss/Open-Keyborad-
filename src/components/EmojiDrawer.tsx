import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Search, X } from 'lucide-react';
import {
  EMOJI_BY_CHAR,
  EMOJI_CATEGORIES,
  EMOJI_DATABASE,
  EMOJIS_BY_CATEGORY,
} from '../data/emojisAndSymbols';
import { EmojiCategory, EmojiEntry, KeyboardThemePalette } from '../types/keyboard';

interface EmojiDrawerProps {
  theme: KeyboardThemePalette;
  isGlassOrCustomBg: boolean;
  heightPx: number;
  activeLangIsRtl: boolean;
  recentEmojis: string[];
  onSelectEmoji: (emoji: string) => void;
  onBackspace: () => void;
  onClose: () => void;
}

const INITIAL_BATCH = 96;
const BATCH_STEP = 120;

export const EmojiDrawer: React.FC<EmojiDrawerProps> = React.memo(
  ({
    theme,
    isGlassOrCustomBg,
    heightPx,
    activeLangIsRtl,
    recentEmojis,
    onSelectEmoji,
    onBackspace,
    onClose,
  }) => {
    const [emojiQuery, setEmojiQuery] = useState('');
    const [emojiCategory, setEmojiCategory] = useState<EmojiCategory>('smileys');
    const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const filteredEmojis = useMemo<EmojiEntry[]>(() => {
      const q = emojiQuery.trim().toLowerCase();
      if (q) {
        return EMOJI_DATABASE.filter(
          (e) =>
            e.nameAr.toLowerCase().includes(q) ||
            e.nameEn.toLowerCase().includes(q) ||
            e.keywords.some((k) => k.includes(q))
        );
      }
      if (emojiCategory === 'recent') {
        return recentEmojis
          .map((ch) => EMOJI_BY_CHAR.get(ch))
          .filter((x): x is EmojiEntry => Boolean(x));
      }
      return EMOJIS_BY_CATEGORY[emojiCategory] || [];
    }, [emojiQuery, emojiCategory, recentEmojis]);

    useEffect(() => {
      setVisibleCount(INITIAL_BATCH);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }, [emojiCategory, emojiQuery]);

    const visibleEmojis = useMemo(
      () => filteredEmojis.slice(0, visibleCount),
      [filteredEmojis, visibleCount]
    );

    const handleScroll = () => {
      const el = scrollContainerRef.current;
      if (!el) return;
      if (
        visibleCount < filteredEmojis.length &&
        el.scrollTop + el.clientHeight >= el.scrollHeight - 140
      ) {
        setVisibleCount((prev) => Math.min(prev + BATCH_STEP, filteredEmojis.length));
      }
    };

    return (
      <div
        dir="rtl"
        className="flex flex-col px-2.5 pt-2 pb-1"
        style={{
          backgroundColor: isGlassOrCustomBg ? 'rgba(0,0,0,0.22)' : theme.drawerBg,
          height: `${heightPx}px`,
          contain: 'layout style',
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
              placeholder={`بحث في ${EMOJI_DATABASE.length} إيموجي (أندرويد 16، قلب، ضحك...)`}
              className="w-full bg-transparent text-[13px] focus:outline-none"
              style={{ color: theme.keyText }}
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
            onClick={onClose}
            className="rounded-[8px] px-3 py-1.5 text-[13px] font-medium"
            style={{
              backgroundColor: theme.specialKeyBg,
              color: theme.specialKeyText,
            }}
          >
            تم
          </button>
        </div>

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="kb-scroll flex-1 overflow-y-auto"
        >
          {visibleEmojis.length === 0 ? (
            <div
              className="flex h-full items-center justify-center text-[13px] opacity-60"
              style={{ color: theme.keyText }}
            >
              لا توجد نتائج مطابقة لـ "{emojiQuery}"
            </div>
          ) : (
            <div className="emoji-font grid grid-cols-8 gap-1">
              {visibleEmojis.map((em) => (
                <button
                  key={em.char}
                  type="button"
                  onClick={() => onSelectEmoji(em.char)}
                  title={`${em.nameAr} (${em.nameEn})`}
                  className="flex h-9 items-center justify-center rounded-lg text-[23px] active:scale-110"
                >
                  {em.char}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className="mt-1 flex items-center justify-between gap-1 border-t pt-1"
          style={{ borderColor: theme.predictiveDivider }}
        >
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md px-2 py-1 text-[12px] font-semibold"
            style={{ color: theme.specialKeyText }}
          >
            {activeLangIsRtl ? 'أ ب' : 'ABC'}
          </button>
          <div className="kb-scroll flex flex-1 items-center gap-0.5 overflow-x-auto">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setEmojiQuery('');
                  setEmojiCategory(cat.id);
                }}
                title={cat.labelAr}
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[14px] ${
                  emojiCategory === cat.id && !emojiQuery
                    ? 'bg-black/15 dark:bg-white/20'
                    : 'opacity-65'
                }`}
              >
                {cat.icon}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onBackspace}
            className="shrink-0 rounded-md p-1.5"
            style={{ color: theme.specialKeyText }}
            aria-label="حذف"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }
);

EmojiDrawer.displayName = 'EmojiDrawer';
