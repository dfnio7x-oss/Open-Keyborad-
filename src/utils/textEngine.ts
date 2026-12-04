import {
  ARABIC_ROWS,
  BASE_DICTIONARIES,
  BIGRAM_SUGGESTIONS,
  ENGLISH_ROWS,
  FRENCH_ROWS,
  SPANISH_ROWS,
} from '../data/dictionaries';
import {
  LanguageCode,
  LearnedWordEntry,
  PredictionCandidate,
  TextShortcut,
} from '../types/keyboard';

// Normalize Arabic characters lightly for fuzzy matching
export function normalizeArabic(text: string): string {
  return text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '');
}

// Damerau-Levenshtein distance for smart typo detection
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

export function detectWordLanguage(word: string, fallback: LanguageCode): LanguageCode {
  if (/[\u0600-\u06FF]/.test(word)) return 'ar';
  if (/[a-zA-Z]/.test(word)) return fallback === 'ar' ? 'en' : fallback;
  return fallback;
}

export function getActiveDictionaries(
  activeLang: LanguageCode,
  enabledLanguages: LanguageCode[],
  simultaneousMultilingual: boolean,
  learnedWords: Record<string, LearnedWordEntry>
): Array<{ word: string; lang: LanguageCode; score: number }> {
  const langsToUse: LanguageCode[] = simultaneousMultilingual
    ? enabledLanguages.length > 0
      ? enabledLanguages
      : [activeLang]
    : [activeLang];

  const seen = new Map<string, { word: string; lang: LanguageCode; score: number }>();

  // Learned user words get strong personal style priority
  Object.values(learnedWords).forEach((entry) => {
    if (langsToUse.includes(entry.lang)) {
      const key = entry.word.toLowerCase();
      seen.set(key, {
        word: entry.word,
        lang: entry.lang,
        score: 50 + Math.min(entry.count * 12, 180),
      });
    }
  });

  langsToUse.forEach((lang) => {
    const words = BASE_DICTIONARIES[lang] || [];
    words.forEach((w, idx) => {
      const key = w.toLowerCase();
      const baseScore = Math.max(10, 45 - idx * 0.15) + (lang === activeLang ? 8 : 0);
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, { word: w, lang, score: baseScore });
      }
    });
  });

  return Array.from(seen.values());
}

export function getPredictions(params: {
  currentWord: string;
  previousWord: string;
  activeLang: LanguageCode;
  enabledLanguages: LanguageCode[];
  simultaneousMultilingual: boolean;
  smartAutocorrect: boolean;
  learnedWords: Record<string, LearnedWordEntry>;
  shortcuts: TextShortcut[];
}): PredictionCandidate[] {
  const {
    currentWord,
    previousWord,
    activeLang,
    enabledLanguages,
    simultaneousMultilingual,
    smartAutocorrect,
    learnedWords,
    shortcuts,
  } = params;

  const trimmed = currentWord.trim();

  // Case 1: Empty current word -> contextual next-word predictions (bigrams + learned high freq)
  if (!trimmed) {
    const prevClean = previousWord.trim().toLowerCase();
    const prevNorm = normalizeArabic(previousWord.trim());
    const bigramMatches =
      BIGRAM_SUGGESTIONS[previousWord.trim()] ||
      BIGRAM_SUGGESTIONS[prevClean] ||
      BIGRAM_SUGGESTIONS[prevNorm];

    if (bigramMatches && bigramMatches.length > 0) {
      return bigramMatches.slice(0, 3).map((word) => ({
        text: word,
        type: 'next',
        lang: detectWordLanguage(word, activeLang),
      }));
    }

    // Default starter suggestions for the active language
    if (activeLang === 'ar') {
      return [
        { text: 'السلام', type: 'next', lang: 'ar' },
        { text: 'مرحبا', type: 'next', lang: 'ar' },
        { text: 'صباح', type: 'next', lang: 'ar' },
      ];
    }
    if (activeLang === 'fr') {
      return [
        { text: 'Bonjour', type: 'next', lang: 'fr' },
        { text: 'Merci', type: 'next', lang: 'fr' },
        { text: 'Comment', type: 'next', lang: 'fr' },
      ];
    }
    if (activeLang === 'es') {
      return [
        { text: 'Hola', type: 'next', lang: 'es' },
        { text: 'Gracias', type: 'next', lang: 'es' },
        { text: 'Buenos', type: 'next', lang: 'es' },
      ];
    }
    return [
      { text: 'The', type: 'next', lang: 'en' },
      { text: 'I', type: 'next', lang: 'en' },
      { text: 'Hello', type: 'next', lang: 'en' },
    ];
  }

  // Case 2: Check text shortcuts exact match first
  const shortcutMatch = shortcuts.find(
    (s) => s.trigger.toLowerCase() === trimmed.toLowerCase()
  );

  const dict = getActiveDictionaries(
    activeLang,
    enabledLanguages,
    simultaneousMultilingual,
    learnedWords
  );

  const lowerInput = trimmed.toLowerCase();
  const normInput = normalizeArabic(lowerInput);
  const isInputArabic = /[\u0600-\u06FF]/.test(trimmed);

  // Prefix completions
  const completions: Array<{ word: string; lang: LanguageCode; score: number }> = [];
  // Autocorrect fuzzy matches
  const fuzzy: Array<{ word: string; lang: LanguageCode; score: number; dist: number }> = [];

  for (const item of dict) {
    const itemIsArabic = item.lang === 'ar';
    if (isInputArabic !== itemIsArabic) continue;

    const lowerItem = item.word.toLowerCase();
    const normItem = normalizeArabic(lowerItem);

    if (lowerItem === lowerInput || normItem === normInput) {
      completions.push({ ...item, score: item.score + 80 });
      continue;
    }

    if (lowerItem.startsWith(lowerInput) || normItem.startsWith(normInput)) {
      completions.push({
        ...item,
        score: item.score + 30 - Math.min(item.word.length - trimmed.length, 12),
      });
      continue;
    }

    if (smartAutocorrect && trimmed.length >= 2) {
      const maxDist = trimmed.length <= 4 ? 1 : 2;
      const dist = isInputArabic
        ? editDistance(normInput, normItem)
        : editDistance(lowerInput, lowerItem);

      if (dist > 0 && dist <= maxDist && Math.abs(item.word.length - trimmed.length) <= 2) {
        // Bonus if first char matches
        const firstBonus = normItem[0] === normInput[0] ? 25 : 0;
        fuzzy.push({
          ...item,
          dist,
          score: item.score + firstBonus - dist * 30,
        });
      }
    }
  }

  completions.sort((a, b) => b.score - a.score);
  fuzzy.sort((a, b) => b.score - a.score);

  const results: PredictionCandidate[] = [];

  // Slot 1 (left in LTR / start): Original typed word in quotes like iOS
  results.push({
    text: trimmed,
    type: 'exact',
    lang: detectWordLanguage(trimmed, activeLang),
    isOriginalQuote: true,
  });

  // If shortcut matched, prioritize it as center slot!
  if (shortcutMatch) {
    results.push({
      text: shortcutMatch.replacement,
      type: 'shortcut',
      lang: detectWordLanguage(shortcutMatch.replacement, activeLang),
    });
  }

  // Merge top completions & fuzzy autocorrections
  const seenWords = new Set<string>([lowerInput]);
  if (shortcutMatch) seenWords.add(shortcutMatch.replacement.toLowerCase());

  const merged = [
    ...completions.map((c) => ({
      text: c.word,
      type: (c.word.toLowerCase() === lowerInput ? 'exact' : 'completion') as PredictionCandidate['type'],
      lang: c.lang,
      score: c.score,
    })),
    ...fuzzy.map((f) => ({
      text: f.word,
      type: 'autocorrect' as const,
      lang: f.lang,
      score: f.score,
    })),
  ].sort((a, b) => b.score - a.score);

  for (const cand of merged) {
    if (results.length >= 3) break;
    const key = cand.text.toLowerCase();
    if (!seenWords.has(key)) {
      seenWords.add(key);
      // Preserve capitalization if user started with uppercase
      let finalText = cand.text;
      if (
        cand.lang !== 'ar' &&
        trimmed[0] &&
        trimmed[0] === trimmed[0].toUpperCase() &&
        trimmed[0] !== trimmed[0].toLowerCase()
      ) {
        finalText = finalText.charAt(0).toUpperCase() + finalText.slice(1);
      }
      results.push({
        text: finalText,
        type: cand.type,
        lang: cand.lang,
      });
    }
  }

  // Pad to 3 slots cleanly if fewer matches
  while (results.length < 3) {
    const fallbackPool = BASE_DICTIONARIES[activeLang] || BASE_DICTIONARIES.en;
    const nextFallback = fallbackPool.find((w) => !seenWords.has(w.toLowerCase()));
    if (!nextFallback) break;
    seenWords.add(nextFallback.toLowerCase());
    results.push({
      text: nextFallback,
      type: 'completion',
      lang: activeLang,
    });
  }

  return results.slice(0, 3);
}

// Get key coordinate map for swipe/glide decoding
function getKeyCoordinates(lang: LanguageCode): Record<string, { x: number; y: number }> {
  const rows =
    lang === 'ar'
      ? ARABIC_ROWS
      : lang === 'fr'
      ? FRENCH_ROWS
      : lang === 'es'
      ? SPANISH_ROWS
      : ENGLISH_ROWS;

  const coords: Record<string, { x: number; y: number }> = {};
  rows.forEach((row, rIdx) => {
    const offset = rIdx === 1 && lang === 'en' ? 0.5 : rIdx === 2 && lang === 'en' ? 1.5 : 0;
    row.forEach((ch, cIdx) => {
      coords[ch] = { x: (cIdx + offset) / Math.max(row.length, 10), y: rIdx / 3 };
    });
  });
  return coords;
}

export function decodeSwipePath(params: {
  swipedKeys: string[];
  activeLang: LanguageCode;
  enabledLanguages: LanguageCode[];
  simultaneousMultilingual: boolean;
  learnedWords: Record<string, LearnedWordEntry>;
}): PredictionCandidate[] {
  const { swipedKeys, activeLang, enabledLanguages, simultaneousMultilingual, learnedWords } = params;
  if (swipedKeys.length < 2) return [];

  // Deduplicate consecutive identical keys
  const deduped: string[] = [];
  for (const k of swipedKeys) {
    if (deduped[deduped.length - 1] !== k) {
      deduped.push(k);
    }
  }
  if (deduped.length < 2) return [];

  const firstKey = normalizeArabic(deduped[0].toLowerCase());
  const lastKey = normalizeArabic(deduped[deduped.length - 1].toLowerCase());
  const pathStr = normalizeArabic(deduped.join('').toLowerCase());

  const dict = getActiveDictionaries(
    activeLang,
    enabledLanguages,
    simultaneousMultilingual,
    learnedWords
  );

  const coords = getKeyCoordinates(activeLang);
  const scored: Array<{ word: string; lang: LanguageCode; score: number }> = [];

  for (const entry of dict) {
    if (entry.word.length < 2) continue;
    const isArabicWord = entry.lang === 'ar';
    const pathIsArabic = /[\u0600-\u06FF]/.test(pathStr);
    if (isArabicWord !== pathIsArabic) continue;

    const normWord = normalizeArabic(entry.word.toLowerCase());
    // Must start near first swiped key and end near last swiped key
    const wFirst = normWord[0];
    const wLast = normWord[normWord.length - 1];

    let anchorScore = 0;
    if (wFirst === firstKey) anchorScore += 45;
    else if (deduped.slice(0, 2).some((k) => normalizeArabic(k) === wFirst)) anchorScore += 20;

    if (wLast === lastKey) anchorScore += 45;
    else if (deduped.slice(-2).some((k) => normalizeArabic(k) === wLast)) anchorScore += 20;

    if (anchorScore < 40) continue;

    // Check ordered subsequence coverage of word letters along the swipe path
    let pIdx = 0;
    let matchedChars = 0;
    for (let i = 0; i < normWord.length; i++) {
      const ch = normWord[i];
      const foundAt = pathStr.indexOf(ch, pIdx);
      if (foundAt !== -1) {
        matchedChars++;
        pIdx = foundAt + 1;
      } else if (coords[ch] && coords[deduped[Math.min(i, deduped.length - 1)]]) {
        const c1 = coords[ch];
        const c2 = coords[deduped[Math.min(i, deduped.length - 1)]];
        const dist = Math.hypot(c1.x - c2.x, c1.y - c2.y);
        if (dist < 0.16) matchedChars += 0.5;
      }
    }

    const coverage = matchedChars / normWord.length;
    if (coverage < 0.55) continue;

    const lengthPenalty = Math.abs(normWord.length - deduped.length) * 4;
    const totalScore = anchorScore + coverage * 70 + entry.score * 0.4 - lengthPenalty;
    scored.push({ word: entry.word, lang: entry.lang, score: totalScore });
  }

  scored.sort((a, b) => b.score - a.score);

  const unique: PredictionCandidate[] = [];
  const seen = new Set<string>();
  for (const s of scored) {
    if (unique.length >= 3) break;
    if (!seen.has(s.word)) {
      seen.add(s.word);
      unique.push({ text: s.word, type: 'completion', lang: s.lang });
    }
  }

  return unique;
}
