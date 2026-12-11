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
import {
  ClipboardItem,
  CustomBgMedia,
  KeyboardSettings,
  LanguageCode,
  LearnedWordEntry,
  TextShortcut,
} from '../types/keyboard';
import { SmartKeyboard } from './SmartKeyboard';

interface PhonePreviewProps {
  settings: KeyboardSettings;
  onUpdateSettings: <K extends keyof KeyboardSettings>(key: K, value: KeyboardSettings[K]) => void;
  shortcuts: TextShortcut[];
  learnedWords: Record<string, LearnedWordEntry>;
  onLearnWord: (word: string, lang: LanguageCode) => void;
  clipboardItems: ClipboardItem[];
  onCopyToClipboard: (text: string) => void;
  onDeleteClipboardItem: (id: string) => void;
  onTogglePinClipboard: (id: string) => void;
  customBgMedia?: CustomBgMedia | null;
  onCloseMobile?: () => void;
}

interface SentMessage {
  id: string;
  text: string;
  time: string;
}

export const PhonePreview: React.FC<PhonePreviewProps> = React.memo(({
  settings,
  onUpdateSettings,
  shortcuts,
  learnedWords,
  onLearnWord,
  clipboardItems,
  onCopyToClipboard,
  onDeleteClipboardItem,
  onTogglePinClipboard,
  customBgMedia = null,
  onCloseMobile,
}) => {
  const isEn = settings.appLanguage === 'en';
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<SentMessage[]>([
    {
      id: 'm1',
      text: 'جرّب الكتابة، السحب (Swipe)، أو تخصيص خلفية الكيبورد بصورة أو فيديو MP4.',
      time: '9:41',
    },
  ]);
  const [isSensitiveField, setIsSensitiveField] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // تغييرات ألوان الكيبورد تؤثر على الكيبورد فقط؛ مظهر شاشة الدردشة يتبع إعداد التطبيق المستقل
  const isAppDark = settings.appColorMode === 'dark';
  const chatAccent = isAppDark ? '#0A84FF' : '#007AFF';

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

  const copyValueToClipboard = (valueToCopy: string) => {
    const clean = valueToCopy.trim();
    if (!clean) return;
    onCopyToClipboard(clean);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(clean).catch(() => {});
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 1400);
  };

  const handleCopyDraft = () => {
    const valueToCopy = draft.trim() || messages[messages.length - 1]?.text || '';
    copyValueToClipboard(valueToCopy);
  };

  const handleInputCopyOrCut = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const selected = start !== end ? input.value.slice(start, end) : input.value;
    if (selected.trim()) {
      onCopyToClipboard(selected.trim());
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1400);
    }
  };

  return (
    <div
      className={`flex w-full max-w-[393px] flex-col overflow-hidden rounded-[40px] border-[6px] shadow-[0_24px_60px_rgba(0,0,0,0.22)] ${
        isAppDark
          ? 'border-[#2C2C2E] bg-black text-white'
          : 'border-[#1C1C1E] bg-white text-black'
      }`}
    >
      {/* Status Bar */}
      <div
        dir="ltr"
        className={`flex items-center justify-between px-6 pt-3 pb-2 text-[12px] font-semibold ${
          isAppDark ? 'bg-black text-white' : 'bg-[#F9F9FB] text-black'
        }`}
      >
        <span className="tabular-nums">9:41</span>
        <div className="h-[22px] w-[80px] rounded-full bg-black ring-1 ring-white/10" />
        <div className="flex items-center gap-1.5">
          <Signal className="h-3.5 w-3.5" />
          <Wifi className="h-3.5 w-3.5" />
          <BatteryFull className="h-4 w-4" />
        </div>
      </div>

      {/* Preview Header */}
      <div
        className={`flex items-center justify-between border-b px-4 py-2.5 ${
          isAppDark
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
              aria-label={isEn ? 'Close preview' : 'إغلاق المعاينة'}
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="text-[14px] font-semibold leading-tight">
              {isEn ? 'Open-Keybord · Live Preview' : 'Open-Keybord · تجربة مباشرة'}
            </div>
            <div className="text-[11px] opacity-60">
              {settings.simultaneousMultilingual && settings.enabledLanguages.length > 1
                ? isEn
                  ? 'Bilingual mode active (Arabic + English)'
                  : 'وضع تعدد اللغات نشط (عربي + إنجليزي)'
                : isEn
                ? 'Live preview'
                : 'معاينة فورية'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsSensitiveField((prev) => !prev)}
            title={isEn ? 'Toggle password field mode' : 'تبديل وضع حقل كلمة المرور لاختبار الخصوصية'}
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
            <span>
              {isSensitiveField
                ? isEn
                  ? 'Sensitive'
                  : 'حقل سري'
                : isEn
                ? 'Standard'
                : 'نص عادي'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopyDraft}
            title={isEn ? 'Copy text to clipboard' : 'نسخ النص إلى الحافظة'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 opacity-80 hover:opacity-100 dark:bg-white/10"
            aria-label={isEn ? 'Copy to clipboard' : 'نسخ إلى الحافظة'}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          {draft && (
            <button
              type="button"
              onClick={() => setDraft('')}
              title={isEn ? 'Clear text' : 'مسح النص'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 opacity-80 hover:opacity-100 dark:bg-white/10"
              aria-label={isEn ? 'Clear text' : 'مسح النص'}
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div
        className={`kb-scroll flex h-[175px] flex-col justify-end gap-2 overflow-y-auto px-3.5 py-3 ${
          isAppDark ? 'bg-black' : 'bg-white'
        }`}
      >
        {copiedNotice && (
          <div className="self-center rounded-full bg-black/75 px-3 py-1 text-[11px] text-white dark:bg-white/20">
            {isEn ? 'Copied & saved to clipboard' : 'تم النسخ وحفظه في الحافظة'}
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="group flex items-end gap-1.5 self-start max-w-[92%]">
            <div
              dir="auto"
              className="rounded-[18px] rounded-br-[4px] px-3.5 py-2 text-[14px] leading-relaxed text-white shadow-xs"
              style={{ backgroundColor: chatAccent }}
            >
              <p>{msg.text}</p>
            </div>
            <button
              type="button"
              onClick={() => copyValueToClipboard(msg.text)}
              title={isEn ? 'Copy message to clipboard' : 'نسخ هذه الرسالة للحافظة'}
              aria-label={isEn ? 'Copy message' : 'نسخ الرسالة'}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/6 text-current opacity-65 transition-opacity hover:opacity-100 dark:bg-white/10"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Composer Bar */}
      <div
        className={`flex items-end gap-2 border-t px-3 py-2 ${
          isAppDark ? 'border-white/10 bg-black' : 'border-black/8 bg-white'
        }`}
      >
        <div
          className={`flex min-h-[38px] flex-1 items-center rounded-[20px] border px-3.5 py-1.5 ${
            isAppDark
              ? 'border-white/15 bg-[#1C1C1E]'
              : 'border-black/15 bg-[#F9F9FB]'
          }`}
        >
          <input
            type={isSensitiveField ? 'password' : 'text'}
            dir="auto"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onCopy={handleInputCopyOrCut}
            onCut={handleInputCopyOrCut}
            placeholder={
              isSensitiveField
                ? isEn
                  ? 'Protected password field...'
                  : 'حقل كلمة مرور محمي...'
                : isEn
                ? 'Type or swipe on keyboard...'
                : 'اكتب أو اسحب على الكيبورد...'
            }
            className="w-full bg-transparent text-[15px] placeholder:opacity-45 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleSend}
          disabled={!draft.trim()}
          aria-label={isEn ? 'Send' : 'إرسال'}
          style={{
            backgroundColor: draft.trim()
              ? chatAccent
              : isAppDark
              ? '#3A3A3C'
              : '#AEB3BE',
          }}
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:opacity-40"
        >
          <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Live Smart Keyboard */}
      <SmartKeyboard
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
        customBgMedia={customBgMedia}
        isSensitiveField={isSensitiveField}
        onSubmitReturn={handleSend}
      />
    </div>
  );
});

PhonePreview.displayName = 'PhonePreview';

