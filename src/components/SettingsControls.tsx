import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[31px] w-[51px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 ${
        checked ? 'bg-[#34C759] dark:bg-[#30D158]' : 'bg-[#E9E9EA] dark:bg-[#39393D]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          checked ? 'rtl:-translate-x-[20px] ltr:translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  );
};

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  swatch?: string;
}

interface SettingsDropdownProps<T extends string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (val: T) => void;
  ariaLabel: string;
}

export function SettingsDropdown<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: SettingsDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className="relative inline-block text-start">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 py-1 text-[15px] text-[#8E8E93] transition-colors hover:bg-black/5 active:bg-black/10 dark:text-[#98989D] dark:hover:bg-white/10"
      >
        {current?.swatch && (
          <span
            className="inline-block h-3.5 w-3.5 rounded-full border border-black/10 dark:border-white/20"
            style={{ backgroundColor: current.swatch }}
          />
        )}
        <span className="max-w-[165px] truncate font-normal text-[#6C6C70] dark:text-[#98989D]">
          {current?.label}
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#8E8E93]" />
      </button>

      {open && (
        <div
          role="menu"
          className="rtl:left-0 ltr:right-0 absolute top-full z-50 mt-1.5 min-w-[215px] overflow-hidden rounded-[14px] border border-black/8 bg-white/95 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-white/12 dark:bg-[#2C2C2E]/95"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitem"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-start text-[15px] text-black transition-colors hover:bg-[#007AFF]/10 active:bg-[#007AFF]/15 dark:text-white dark:hover:bg-white/10"
              >
                <div className="flex items-center gap-2.5 truncate">
                  {opt.swatch && (
                    <span
                      className="inline-block h-4 w-4 shrink-0 rounded-full border border-black/15 dark:border-white/20"
                      style={{ backgroundColor: opt.swatch }}
                    />
                  )}
                  <span className={selected ? 'font-medium' : 'font-normal'}>
                    {opt.label}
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
  );
}

interface SettingsIconBadgeProps {
  color: string;
  children: React.ReactNode;
}

export const SettingsIconBadge: React.FC<SettingsIconBadgeProps> = ({ color, children }) => (
  <span
    className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white shadow-xs"
    style={{ backgroundColor: color }}
  >
    {children}
  </span>
);
