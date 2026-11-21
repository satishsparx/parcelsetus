import { useEffect, useId, useRef, useState } from 'react';
import { Check, Clock3, Moon, Sun } from 'lucide-react';
import useTheme from './useTheme.js';

const options = [
  { value: 'auto', label: 'Auto', Icon: Clock3 },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

export default function ThemeSelector({ className = '' }) {
  const { preference, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const choose = value => {
    setPreference(value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={`theme-selector ${open ? 'menu-open' : ''} ${className}`.trim()} ref={rootRef}>
      <button
        className="theme-trigger"
        type="button"
        aria-label="Choose color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        title="Choose color theme"
        onClick={() => setOpen(current => !current)}
        ref={triggerRef}
      >
        <Moon size={17} aria-hidden="true" />
      </button>
      {open && (
        <div className="theme-menu" id={menuId} role="menu" aria-label="Color theme">
          {options.map(({ value, label, Icon }) => (
            <button
              className={`theme-option ${preference === value ? 'selected' : ''}`}
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={preference === value}
              onClick={() => choose(value)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
              {preference === value && <Check className="theme-option-check" size={15} />}
            </button>
          ))}
          <p className="theme-menu-hint">Auto follows local time: light 7am–7pm.</p>
        </div>
      )}
    </div>
  );
}
