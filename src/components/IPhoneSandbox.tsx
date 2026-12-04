import React, { useState } from 'react';
import {
  ArrowUp,
  BatteryFull,
  Copy,
  Eraser,
  Lock,
  LockOpen,
  Signal,
  Wifi,
  X,
} from 'lucide-react';
import { ACCENT_COLORS, KEYBOARD_THEMES } from '../data/dictionaries';
import {
  ClipboardItem,
  KeyboardSettings,
  LanguageCode,
  LearnedWordEntry,
  TextShortcut,
} from '../types/keyboard';
import { IOSKeyboard } from './IOSKeyboard';

interface IPhoneSandboxProps {
  settings: KeyboardSettings;
  onUpdateSettings: <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => void;
  shortcuts: TextShortcut[];
  learnedWords: Record<string, LearnedWordEntry>;
  onLearnWord: (word: string, lang: LanguageCode) => void;
  clipboardItems: ClipboardItem[];
  onCopyToClipboard: (text: string) => void;
  onDeleteClipboardItem: (id: string) => void;
  onTogglePinClipboard: (id: string) => void;
  onCloseMobile?: () => void;
}

interface SentMessage {
  id: string;
  text: string;
  time: string;
}

export const IPhoneSandbox: React.FC<IPhoneSandboxProps> = ({
  settings,
  onUpdateSettings,
  shortcuts,
  learnedWords,
  onLearnWord,
  clipboardItems,
  onCopyToClipboard,
  onDeleteClipboardItem,
  onTogglePinClipboard,
  onCloseMobile,
}) => {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<SentMessage[]>([
    {
      id: 'm1',
      text: 'جرّب الكتابة بالضغط أو السحب (Swipe)، أو اكتب "سل" ثم مسافة لتجربة الاختصارات.',
      time: '9:41',
    },
  ]);
  const [isSensitiveField, setIsSensitiveField] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const theme = KEYBOARD_THEMES[settings.themeId];
  const accent = ACCENT_COLORS[settings.accentColor];
  const accentHex = theme.isDark ? accent.darkHex : accent.hex;

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const now = new Date();
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    setMessages((prev) => [
      ...prev,
      { id: `msg-${Date.now()}`, text: isSensitiveField ? '••••••••' : trimmed, time: timeStr },
    ]);
    setDraft('');
  };

  const handleCopyDraft = () => {
    const valueToCopy = draft.trim() || messages[messages.length - 1]?.text || '';
    if (!valueToCopy) return;
    onCopyToClipboard(valueToCopy);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(valueToCopy).catch(() => {});
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 1400);
  };

  return (
    <div
      className={`flex w-full max-w-[393px] flex-col overflow-hidden rounded-[44px] border-[6px] shadow-[0_24px_60px_rgba(0,0,0,0.22)] transition-colors duration-200 ${
        theme.isDark
          ? 'border-[#2C2C2E] bg-black text-white'
          : 'border-[#1C1C1E] bg-white text-black'
      }`}
    >
      {/* iPhone Status Bar & Dynamic Island */}
      <div
        dir="ltr"
        className={`flex items-center justify-between px-6 pt-3 pb-2 text-[12px] font-semibold ${
          theme.isDark ? 'bg-black text-white' : 'bg-[#F9F9FB] text-black'
        }`}
      >
        <span className="tabular-nums">9:41</span>
        <div className="h-[24px] w-[88px] rounded-full bg-black ring-1 ring-white/10" />
        <div className="flex items-center gap-1.5">
          <Signal className="h-3.5 w-3.5" />
          <Wifi className="h-3.5 w-3.5" />
          <BatteryFull className="h-4 w-4" />
        </div>
      </div>

      {/* Mini iOS App Navigation Bar inside Preview */}
      <div
        className={`flex items-center justify-between border-b px-4 py-2.5 ${
          theme.isDark
            ? 'border-white/10 bg-[#1C1C1E]/85'
            : 'border-black/8 bg-[#F9F9FB]/90'
        }`}
      >
        <div className="flex items-center gap-2">
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 dark:bg-white/10"
              aria-label="إغلاق المعاينة"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="text-[14px] font-semibold leading-tight">تجربة الكيبورد المباشرة</div>
            <div className="text-[11px] opacity-60">
              {settings.simultaneousMultilingual && settings.enabledLanguages.length > 1
                ? 'وضع تعدد اللغات نشط'
                : 'معاينة فورية'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsSensitiveField((prev) => !prev)}
            title="تبديل وضع حقل كلمة المرور لاختبار الخصوصية"
            className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium transition-colors ${
              isSensitiveField
                ? 'bg-[#FF9500]/15 text-[#FF9500]'
                : 'bg-black/5 text-current opacity-75 dark:bg-white/10'
            }`}
          >
            {isSensitiveField ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <LockOpen className="h-3.5 w-3.5" />
            )}
            <span>{isSensitiveField ? 'حقل سري' : 'نص عادي'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyDraft}
            title="نسخ إلى الحافظة"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 opacity-80 hover:opacity-100 dark:bg-white/10"
            aria-label="نسخ إلى الحافظة"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          {draft && (
            <button
              type="button"
              onClick={() => setDraft('')}
              title="مسح النص"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 opacity-80 hover:opacity-100 dark:bg-white/10"
              aria-label="مسح النص"
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div
        className={`ios-scroll flex h-[180px] flex-col justify-end gap-2 overflow-y-auto px-3.5 py-3 ${
          theme.isDark ? 'bg-black' : 'bg-white'
        }`}
      >
        {copiedNotice && (
          <div className="self-center rounded-full bg-black/75 px-3 py-1 text-[11px] text-white dark:bg-white/20">
            تم النسخ إلى سجل الحافظة
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            dir="auto"
            className="max-w-[85%] self-start rounded-[18px] rounded-br-[4px] px-3.5 py-2 text-[14px] leading-relaxed text-white shadow-xs"
            style={{ backgroundColor: accentHex }}
          >
            <p>{msg.text}</p>
          </div>
        ))}
      </div>

      {/* iMessage-style Composer Bar */}
      <div
        className={`flex items-end gap-2 border-t px-3 py-2 ${
          theme.isDark ? 'border-white/10 bg-black' : 'border-black/8 bg-white'
        }`}
      >
        <div
          className={`flex min-h-[38px] flex-1 items-center rounded-[20px] border px-3.5 py-1.5 ${
            theme.isDark
              ? 'border-white/15 bg-[#1C1C1E]'
              : 'border-black/15 bg-[#F9F9FB]'
          }`}
        >
          <input
            type={isSensitiveField ? 'password' : 'text'}
            dir="auto"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              isSensitiveField
                ? 'حقل كلمة مرور محمي...'
                : 'اكتب أو اسحب على الكيبورد...'
            }
            className="w-full bg-transparent text-[15px] placeholder:opacity-45 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleSend}
          disabled={!draft.trim()}
          aria-label="إرسال"
          style={{ backgroundColor: draft.trim() ? accentHex : theme.specialKeyBg }}
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:opacity-40"
        >
          <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Pixel-Accurate iOS Keyboard */}
      <IOSKeyboard
        text={draft}
        onChangeText={setDraft}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        shortcuts={shortcuts}
        learnedWords={learnedWords}
        onLearnWord={onLearnWord}
        clipboardItems={clipboardItems}
        onCopyToClipboard={onCopyToClipboard}
        onDeleteClipboardItem={onDeleteClipboardItem}
        onTogglePinClipboard={onTogglePinClipboard}
        isSensitiveField={isSensitiveField}
        onSubmitReturn={handleSend}
      />
    </div>
  );
};
