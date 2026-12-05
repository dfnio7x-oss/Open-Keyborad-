import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ALL_SYMBOL_GROUPS,
  SymbolGroupId,
  TOTAL_SYMBOLS_COUNT,
} from '../data/emojisAndSymbols';
import { KeyboardThemePalette } from '../types/keyboard';

interface SymbolsGridProps {
  theme: KeyboardThemePalette;
  accentHex: string;
  isGlass: boolean;
  heightPx: number;
  getKeyVisualStyle: (kind: 'char' | 'special' | 'primary', isPressed: boolean) => React.CSSProperties;
  onInsertSymbol: (symbol: string) => void;
  onClose: () => void;
  onTabFeedback: () => void;
}

function getSymbolGridSpanClass(sym: string): string {
  // Wide calligraphic Arabic ligatures like ﷽ (U+FDFD) require 3 columns so they never overflow
  if (sym === '﷽') return 'col-span-3 px-2 text-[13px]';
  if (sym === 'ﷻ' || sym === 'ﷺ') return 'col-span-2 px-1.5 text-[14px]';
  if (sym.length >= 3) return 'col-span-2 px-1.5 text-[13.5px]';
  return 'col-span-1 text-[17px]';
}

export const SymbolsGrid: React.FC<SymbolsGridProps> = React.memo(({
  theme,
  accentHex,
  isGlass,
  heightPx,
  getKeyVisualStyle,
  onInsertSymbol,
  onClose,
  onTabFeedback,
}) => {
  const [activeGroupId, setActiveGroupId] = useState<SymbolGroupId>('punctuation');
  const [query, setQuery] = useState('');

  const displayedSymbols = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const matchedGroups = ALL_SYMBOL_GROUPS.filter(
        (g) => g.labelAr.includes(q) || g.id.toLowerCase().includes(q)
      );
      if (matchedGroups.length > 0) {
        return matchedGroups.flatMap((g) => g.symbols);
      }
      const all = ALL_SYMBOL_GROUPS.flatMap((g) => g.symbols);
      return all.filter((s) => s.toLowerCase().includes(q));
    }
    return ALL_SYMBOL_GROUPS.find((g) => g.id === activeGroupId)?.symbols || [];
  }, [activeGroupId, query]);

  return (
    <div
      dir="rtl"
      className="flex flex-col px-2.5 pt-2 pb-1.5"
      style={{
        backgroundColor: isGlass ? 'transparent' : theme.drawerBg,
        height: `${heightPx}px`,
      }}
    >
      {/* Top Bar: Search + Count + Done */}
      <div className="mb-1.5 flex items-center gap-1.5">
        <div
          className="flex flex-1 items-center gap-1.5 rounded-[9px] px-2.5 py-1"
          style={{ backgroundColor: theme.drawerCardBg }}
        >
          <Search className="h-3.5 w-3.5 shrink-0 opacity-50" style={{ color: theme.keyText }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`تصفية ${TOTAL_SYMBOLS_COUNT}+ رمز (عملات، أسهم، رياضيات...)`}
            className="w-full bg-transparent text-[12.5px] focus:outline-none"
            style={{ color: theme.keyText }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="opacity-60 hover:opacity-100"
              style={{ color: theme.keyText }}
              aria-label="مسح البحث"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-[8px] px-3 py-1 text-[12.5px] font-medium"
          style={{
            backgroundColor: theme.specialKeyBg,
            color: theme.specialKeyText,
          }}
        >
          تم
        </button>
      </div>

      {/* Category Tabs */}
      {!query.trim() && (
        <div className="kb-scroll mb-2 flex items-center gap-1 overflow-x-auto pb-0.5">
          {ALL_SYMBOL_GROUPS.map((group) => {
            const active = activeGroupId === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  onTabFeedback();
                  setActiveGroupId(group.id);
                }}
                className="shrink-0 rounded-[8px] px-2.5 py-1 text-[11.5px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? accentHex : theme.drawerCardBg,
                  color: active ? '#FFFFFF' : theme.keyText,
                }}
              >
                {group.labelAr}
              </button>
            );
          })}
        </div>
      )}

      {/* Symbols Grid — responsive spans prevent wide Arabic ligature overlaps */}
      <div className="kb-scroll flex-1 overflow-y-auto">
        {displayedSymbols.length === 0 ? (
          <div
            className="flex h-full items-center justify-center text-[13px] opacity-60"
            style={{ color: theme.keyText }}
          >
            لا توجد رموز مطابقة لـ "{query}"
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {displayedSymbols.map((sym, idx) => (
              <button
                key={`${activeGroupId}-${sym}-${idx}`}
                type="button"
                onClick={() => onInsertSymbol(sym)}
                style={getKeyVisualStyle('char', false)}
                className={`flex h-10 min-w-0 items-center justify-center overflow-hidden whitespace-nowrap font-normal active:opacity-70 ${getSymbolGridSpanClass(
                  sym
                )}`}
              >
                <span className="truncate leading-none">{sym}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

SymbolsGrid.displayName = 'SymbolsGrid';

